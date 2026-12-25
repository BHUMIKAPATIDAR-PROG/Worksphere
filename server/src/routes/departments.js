const { Department, User } = require('../models');
const { crud } = require('../utils/crud');
const { ApiError, USER_FIELDS, DEFAULT_DEPARTMENTS, asyncHandler } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

const router = crud(Department, {
  label: 'Department',
  searchFields: ['name', 'description'],
  populate: [{ path: 'head', select: USER_FIELDS }],
  sort: 'name',
  roles: { create: ['admin'], update: ['admin'], remove: ['admin'] },
  allowed: ['name', 'description', 'head'],
  refs: { head: User },
  async decorate(req, rows) {
    const counts = await User.aggregate([
      { $match: { companyId: req.companyId, status: 'active', department: { $in: rows.map((r) => r._id) } } },
      { $group: { _id: '$department', n: { $sum: 1 } } },
    ]);
    const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    rows.forEach((r) => { r.memberCount = map[String(r._id)] || 0; });
  },
  async canDelete(req, doc) {
    if (await User.exists({ companyId: req.companyId, department: doc._id })) throw new ApiError(400, 'This department still has employees. Move them first');
    return true;
  },
});

// Adds the standard departments (Development, Frontend, Backend, QA, UI/UX, HR, Marketing, Sales, Finance) that do not exist yet
router.post('/defaults', authorize('admin'), asyncHandler(async (req, res) => {
  const have = new Set((await Department.find({ companyId: req.companyId }).select('name').lean()).map((d) => d.name.toLowerCase()));
  const missing = DEFAULT_DEPARTMENTS.filter(([n]) => !have.has(n.toLowerCase()));
  if (missing.length) await Department.insertMany(missing.map(([name, description]) => ({ companyId: req.companyId, name, description, isDemo: !!req.user.isDemo })));
  res.json({ added: missing.map(([n]) => n), message: missing.length ? `${missing.length} departments added` : 'All standard departments already exist' });
}));
module.exports = router;
