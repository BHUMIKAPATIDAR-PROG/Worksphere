const express = require('express');
const { Company, User } = require('../models');
const { asyncHandler, ApiError } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');
const { logActivity } = require('../utils/activity');

const router = express.Router();
const hhmm = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');

router.get('/', asyncHandler(async (req, res) => {
  const company = await Company.findById(req.companyId).lean();
  const employees = await User.countDocuments({ companyId: req.companyId, status: 'active' });
  res.json({ ...company, employees });
}));

router.put('/', authorize('admin'), asyncHandler(async (req, res) => {
  const company = await Company.findById(req.companyId);
  const { name, industry, location, description, website, workStart, lateAfter, leavePolicy } = req.body;
  if (name !== undefined) { if (!String(name).trim()) throw new ApiError(400, 'Company name is required'); company.name = name.trim(); }
  ['industry', 'location', 'description', 'website'].forEach((k) => { if (req.body[k] !== undefined) company[k] = String(req.body[k]).slice(0, 300); });
  if (workStart !== undefined) { if (!hhmm(workStart)) throw new ApiError(400, 'Work start must be HH:MM'); company.settings.workStart = workStart; }
  if (lateAfter !== undefined) { if (!hhmm(lateAfter)) throw new ApiError(400, 'Late-after time must be HH:MM'); company.settings.lateAfter = lateAfter; }
  if (leavePolicy) {
    ['casual', 'sick', 'earned'].forEach((k) => {
      if (leavePolicy[k] === undefined) return;
      const n = Number(leavePolicy[k]);
      if (!(n >= 0 && n <= 60)) throw new ApiError(400, `Invalid ${k} leave days`);
      company.settings.leavePolicy[k] = n;
    });
  }
  // public profile fields (shown in the company directory)
  const list = (v) => [...new Set((typeof v === 'string' ? v.split(/[,\n]/) : v).map((x) => String(x).trim()).filter(Boolean))].slice(0, 12).map((x) => x.slice(0, 80));
  const b = req.body;
  if (b.ceoName !== undefined) company.ceoName = String(b.ceoName).trim().slice(0, 100);
  if (b.tagline !== undefined) company.tagline = String(b.tagline).trim().slice(0, 140);
  if (b.workCulture !== undefined) company.workCulture = String(b.workCulture).trim().slice(0, 1200);
  if (b.foundedYear !== undefined) {
    if (b.foundedYear === '' || b.foundedYear === null) company.foundedYear = null;
    else { const y = Number(b.foundedYear); if (!Number.isInteger(y) || y < 1800 || y > new Date().getFullYear()) throw new ApiError(400, 'Enter a valid founded year'); company.foundedYear = y; }
  }
  if (b.coreValues !== undefined) company.coreValues = list(b.coreValues);
  if (b.services !== undefined) company.services = list(b.services);
  if (b.technologies !== undefined) company.technologies = list(b.technologies);
  if (b.locations !== undefined) company.locations = list(b.locations);
  if (b.benefits !== undefined) company.benefits = list(b.benefits);
  if (b.workMode !== undefined) { if (!['', 'Remote', 'Hybrid', 'Office'].includes(b.workMode)) throw new ApiError(400, 'Invalid work mode'); company.workMode = b.workMode; }
  if (b.hiring !== undefined) company.hiring = !!b.hiring;
  if (b.headquarters) ['city', 'state', 'country'].forEach((k) => { if (b.headquarters[k] !== undefined) company.headquarters[k] = String(b.headquarters[k]).trim().slice(0, 60); });
  const url = (v) => { const x = String(v || '').trim().slice(0, 300); if (x && !/^https?:\/\//i.test(x)) throw new ApiError(400, 'Links must start with http:// or https://'); return x; };
  if (b.careersUrl !== undefined) company.careersUrl = url(b.careersUrl);
  if (b.linkedin !== undefined) company.socialLinks.linkedin = url(b.linkedin);
  if (b.leadership !== undefined) { // one per line: "Name - Role"
    company.leadership = String(b.leadership).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l) => { const [n, ...r] = l.split(/\s+[-–]\s+/); return { name: n.slice(0, 80), role: r.join(' - ').slice(0, 80) }; });
  }
  if (b.milestones !== undefined) { // one per line: "2014: Company founded"
    company.milestones = String(b.milestones).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 15).map((l) => { const m = l.match(/^(\d{4})\s*[:\-–]\s*(.+)$/); if (!m) throw new ApiError(400, 'Milestones must look like "2014: Company founded"'); return { year: Number(m[1]), text: m[2].slice(0, 160) }; });
  }
  if (b.isListed !== undefined) company.isListed = !!b.isListed;
  await company.save();
  await logActivity(req, 'update', 'Company', company._id, `${req.user.name} updated company settings`);
  res.json(company);
}));

const { PLANS, limitFor } = require('../utils/plans');
router.get('/plan', asyncHandler(async (req, res) => {
  const c = await Company.findById(req.companyId).select('plan planChangedAt').lean();
  const employees = await User.countDocuments({ companyId: req.companyId, status: 'active' });
  res.json({ plan: c.plan, changedAt: c.planChangedAt, limit: limitFor(c.plan), employees, plans: Object.values(PLANS), billing: 'simulated' });
}));
router.post('/plan', authorize('admin'), asyncHandler(async (req, res) => {
  const { plan } = req.body;
  if (!PLANS[plan]) throw new ApiError(400, 'Unknown plan');
  const c = await Company.findById(req.companyId);
  const employees = await User.countDocuments({ companyId: req.companyId, status: 'active' });
  const max = limitFor(plan);
  if (max && employees > max) throw new ApiError(400, `You have ${employees} active employees, but ${plan} allows ${max}. Deactivate some employees first.`);
  c.plan = plan; c.planChangedAt = new Date();
  await c.save();
  await logActivity(req, 'update', 'Company', c._id, `${req.user.name} changed the plan to ${plan}`);
  res.json({ plan: c.plan, changedAt: c.planChangedAt, limit: max, employees, plans: Object.values(PLANS), billing: 'simulated' });
}));
module.exports = router;
