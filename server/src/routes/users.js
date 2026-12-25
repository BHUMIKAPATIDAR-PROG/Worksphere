const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User, Department, Company } = require('../models');
const { limitFor, PLANS } = require('../utils/plans');
const { crud } = require('../utils/crud');
const { ApiError, asyncHandler, validEmail, validPassword, USER_FIELDS, newOnboarding } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');
const { logActivity } = require('../utils/activity');
const { notify } = require('../utils/notify');

const COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777', '#0d9488', '#2563eb', '#ea580c'];
const FIELDS = ['name', 'email', 'designation', 'department', 'reportingManager', 'phone', 'joiningDate', 'skills', 'role', 'status'];

async function nextEmpId(companyId) {
  const last = await User.find({ companyId }).select('empId').lean();
  const max = last.reduce((m, u) => Math.max(m, parseInt((u.empId || '').replace(/\D/g, ''), 10) || 0), 0);
  return `EMP${String(max + 1).padStart(3, '0')}`;
}
const normalize = (data) => {
  if (typeof data.skills === 'string') data.skills = data.skills.split(',').map((s) => s.trim()).filter(Boolean);
  if (data.role && !['admin', 'manager', 'employee'].includes(data.role)) throw new ApiError(400, 'Invalid role');
  if (data.email !== undefined && !validEmail(data.email)) throw new ApiError(400, 'Please enter a valid email address');
};

const router = crud(User, {
  label: 'Employee',
  titleField: 'name',
  searchFields: ['name', 'email', 'empId', 'designation', 'skills'],
  filterFields: ['department', 'role', 'status', 'reportingManager'],
  populate: [{ path: 'department', select: 'name' }, { path: 'reportingManager', select: USER_FIELDS }],
  sort: 'empId',
  roles: { create: ['admin'], update: ['admin'], remove: ['admin'] },
  allowed: FIELDS,
  refs: { department: Department, reportingManager: User },
  async beforeCreate(req, data) {
    normalize(data);
    if (!data.email || !data.name) throw new ApiError(400, 'Name and email are required');
    const co = await Company.findById(req.companyId).select('plan').lean();
    const max = limitFor(co?.plan);
    if (max && (await User.countDocuments({ companyId: req.companyId, status: 'active' })) >= max) throw new ApiError(402, `Your ${co.plan} plan allows up to ${max} active employees. Upgrade in Settings -> Plan & billing to add more.`);
    const temp = req.body.password || 'Welcome@123';
    if (!validPassword(temp)) throw new ApiError(400, 'Password must be at least 8 characters with a letter and a number');
    data.password = await bcrypt.hash(temp, 10);
    data.empId = await nextEmpId(req.companyId);
    data.avatarColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    data.role = data.role || 'employee';
    data.onboarding = newOnboarding();
    req._tempPassword = temp;
  },
  async afterCreate(req, doc) {
    await notify(req.companyId, [doc._id], { title: 'Welcome to the team!', message: 'Your WorkSphere account is ready.', type: 'success' }, req.user._id, !!req.user.isDemo);
  },
  async beforeUpdate(req, data, doc) {
    normalize(data);
    const self = String(doc._id) === String(req.user._id);
    if (self && ((data.role && data.role !== doc.role) || data.status === 'inactive')) throw new ApiError(400, 'You cannot change your own role or deactivate yourself');
    if (data.reportingManager && String(data.reportingManager) === String(doc._id)) throw new ApiError(400, 'An employee cannot report to themselves');
    if (doc.role === 'admin' && (data.role && data.role !== 'admin' || data.status === 'inactive')) {
      const admins = await User.countDocuments({ companyId: req.companyId, role: 'admin', status: 'active' });
      if (admins <= 1) throw new ApiError(400, 'A company must keep at least one active admin');
    }
  },
  canDelete: async (req, doc) => {
    if (String(doc._id) === String(req.user._id)) throw new ApiError(400, 'You cannot delete your own account');
    return true;
  },
});

// Admin sets a new temporary password for an employee
router.post('/:id/reset-password', authorize('admin'), asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, companyId: req.companyId });
  if (!user) throw new ApiError(404, 'Employee not found');
  const temp = req.body.password || `Temp@${crypto.randomInt(1000, 9999)}`;
  if (!validPassword(temp)) throw new ApiError(400, 'Password must be at least 8 characters with a letter and a number');
  user.password = await bcrypt.hash(temp, 10);
  await user.save();
  await logActivity(req, 'update', 'Employee', user._id, `${req.user.name} reset the password of ${user.name}`);
  res.json({ message: 'Password reset', temporaryPassword: temp });
}));

// ---- Onboarding checklist (admin or the employee's reporting manager can tick items; the employee can read their own)
const canSeeOnboarding = (req, u) => req.user.role === 'admin' || String(u._id) === String(req.user._id) || String(u.reportingManager) === String(req.user._id);
const canEditOnboarding = (req, u) => req.user.role === 'admin' || (req.user.role === 'manager' && String(u.reportingManager) === String(req.user._id));
const progressOf = (list = []) => ({ items: list, done: list.filter((i) => i.done).length, total: list.length, percent: list.length ? Math.round((list.filter((i) => i.done).length / list.length) * 100) : 0 });
async function loadForOnboarding(req) {
  const u = await User.findOne({ _id: req.params.id, companyId: req.companyId }).select('name onboarding reportingManager');
  if (!u) throw new ApiError(404, 'Employee not found');
  return u;
}
router.get('/:id/onboarding', asyncHandler(async (req, res) => {
  const u = await loadForOnboarding(req);
  if (!canSeeOnboarding(req, u)) throw new ApiError(403, 'You cannot view this onboarding checklist');
  res.json({ ...progressOf(u.onboarding), canEdit: canEditOnboarding(req, u) });
}));
router.post('/:id/onboarding/start', authorize('admin'), asyncHandler(async (req, res) => {
  const u = await loadForOnboarding(req);
  if (!u.onboarding.length) { u.onboarding = newOnboarding(); await u.save(); }
  res.json({ ...progressOf(u.onboarding), canEdit: true });
}));
router.patch('/:id/onboarding/:index', authorize('admin', 'manager'), asyncHandler(async (req, res) => {
  const u = await loadForOnboarding(req);
  if (!canEditOnboarding(req, u)) throw new ApiError(403, 'Only an admin or the reporting manager can update onboarding');
  const i = Number(req.params.index);
  if (!Number.isInteger(i) || !u.onboarding[i]) throw new ApiError(404, 'Checklist item not found');
  u.onboarding[i].done = !!req.body.done;
  u.onboarding[i].doneAt = req.body.done ? new Date() : undefined;
  await u.save();
  if (u.onboarding.every((x) => x.done)) await notify(req.companyId, [u._id], { title: 'Onboarding complete 🎉', message: 'You have finished all onboarding steps.', type: 'success' }, req.user._id, !!req.user.isDemo);
  res.json({ ...progressOf(u.onboarding), canEdit: true });
}));

module.exports = router;
