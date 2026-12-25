const express = require('express');
const { Company, User } = require('../models');
const { protect } = require('../middleware/auth');
const { asyncHandler, ApiError } = require('../utils/helpers');

const router = express.Router();
const DEMO_PASSWORD = 'Demo@12345';

// Public: powers the demo company / role selector on the login page
router.get('/companies', asyncHandler(async (req, res) => {
  const companies = await Company.find({ isDemo: true }).sort('createdAt').lean();
  const out = [];
  for (const c of companies) {
    const accounts = await User.find({ companyId: c._id, isDemo: true, role: { $in: ['admin', 'manager'] } }).sort('empId').limit(10).select('email role name').lean();
    const emp = await User.findOne({ companyId: c._id, isDemo: true, role: 'employee', status: 'active' }).sort('empId').select('email role name').lean();
    const employees = await User.countDocuments({ companyId: c._id });
    out.push({ slug: c.slug, name: c.name, industry: c.industry, location: c.location, brandColor: c.brandColor, description: c.description, employees,
      accounts: [accounts.find((a) => a.role === 'admin'), accounts.find((a) => a.role === 'manager'), emp].filter(Boolean) });
  }
  const superAdmin = await User.findOne({ role: 'superadmin', isDemo: true }).select('email name').lean();
  res.json({ password: DEMO_PASSWORD, demoMode: process.env.DEMO_MODE !== 'false', companies: out, superAdmin });
}));

// Reset ALL demo companies back to their original fictional data (real, registered companies are never touched)
router.post('/reset', protect, asyncHandler(async (req, res) => {
  if (!req.user.isDemo || !['admin', 'superadmin'].includes(req.user.role)) throw new ApiError(403, 'Only a demo admin can reset the demo data');
  const { resetDemo } = require('../seed');
  const result = await resetDemo();
  res.json({ message: 'Demo data has been reset', ...result });
}));
module.exports = router;
