const express = require('express');
const { removeFile } = require('../utils/storage');
const models = require('../models');
const { Company, User, Project, Task } = models;
const { asyncHandler, ApiError } = require('../utils/helpers');

const router = express.Router();
const NR = { isReference: { $ne: true } }; // directory-only reference profiles are not workspaces

// Platform operator view. IMPORTANT: only aggregate numbers - the super admin never reads a company's private records.
router.get('/stats', asyncHandler(async (req, res) => {
  const [companies, active, suspended, users, projects, tasks, byPlan] = await Promise.all([
    Company.countDocuments(NR), Company.countDocuments({ ...NR, status: 'active' }), Company.countDocuments({ ...NR, status: 'suspended' }),
    User.countDocuments({ role: { $ne: 'superadmin' } }), Project.countDocuments(), Task.countDocuments(),
    Company.aggregate([{ $match: NR }, { $group: { _id: '$plan', n: { $sum: 1 } } }]),
  ]);
  const growth = await Company.aggregate([{ $match: NR }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  res.json({ companies, active, suspended, users, projects, tasks, byPlan: byPlan.map((p) => ({ name: p._id, value: p.n })), growth: growth.map((g) => ({ month: g._id, companies: g.n })) });
}));

router.get('/companies', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const filter = { ...NR, ...(q ? { name: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') } : {}) };
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  const companies = await Company.find(filter).sort('-createdAt').lean();
  const ids = companies.map((c) => c._id);
  const [emp, proj, tasks, admins] = await Promise.all([
    User.aggregate([{ $match: { companyId: { $in: ids } } }, { $group: { _id: '$companyId', n: { $sum: 1 } } }]),
    Project.aggregate([{ $match: { companyId: { $in: ids } } }, { $group: { _id: '$companyId', n: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { companyId: { $in: ids } } }, { $group: { _id: '$companyId', n: { $sum: 1 } } }]),
    User.find({ companyId: { $in: ids }, role: 'admin' }).select('name email companyId').lean(),
  ]);
  const m = (rows) => Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
  const e = m(emp), p = m(proj), t = m(tasks);
  res.json(companies.map((c) => ({ ...c, employees: e[String(c._id)] || 0, projects: p[String(c._id)] || 0, tasks: t[String(c._id)] || 0, admin: admins.find((a) => String(a.companyId) === String(c._id)) || null })));
}));

router.put('/companies/:id', asyncHandler(async (req, res) => {
  const { status, plan, verified } = req.body;
  const c = await Company.findById(req.params.id);
  if (!c) throw new ApiError(404, 'Company not found');
  if (status) { if (!['active', 'suspended'].includes(status)) throw new ApiError(400, 'Invalid status'); c.status = status; }
  if (plan) { if (!['Free', 'Pro', 'Enterprise'].includes(plan)) throw new ApiError(400, 'Invalid plan'); c.plan = plan; }
  if (verified !== undefined) { c.verified = !!verified; c.verifiedAt = verified ? new Date() : undefined; }
  await c.save();
  res.json(c);
}));

// Review moderation: hide / unhide a public review
router.get('/reviews', asyncHandler(async (req, res) => {
  const rows = await models.Review.find().sort('-createdAt').limit(100).populate('company', 'name slug').lean();
  res.json(rows);
}));
router.put('/reviews/:id', asyncHandler(async (req, res) => {
  const r = await models.Review.findByIdAndUpdate(req.params.id, { hidden: !!req.body.hidden }, { new: true });
  if (!r) throw new ApiError(404, 'Review not found');
  res.json(r);
}));

router.delete('/companies/:id', asyncHandler(async (req, res) => {
  const c = await Company.findById(req.params.id);
  if (!c) throw new ApiError(404, 'Company not found');
  if (c.isDemo) throw new ApiError(400, 'Demo companies cannot be deleted. Use "Reset demo data" instead');
  const files = await models.Document.find({ companyId: c._id }).select('fileId').lean();
  await Promise.all(files.map((f) => removeFile(f.fileId)));
  const authorIds = await models.User.find({ companyId: c._id }).distinct('_id');
  await models.Review.deleteMany({ $or: [{ company: c._id }, { author: { $in: authorIds } }] }); // reviews are not tenant-scoped
  await Promise.all(Object.entries(models).filter(([n]) => !['Company', 'Review'].includes(n)).map(([, M]) => M.deleteMany({ companyId: c._id })));
  await c.deleteOne();
  res.json({ message: 'Company and all its data were deleted' });
}));
module.exports = router;
