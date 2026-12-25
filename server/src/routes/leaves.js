const express = require('express');
const { Leave, Company, User, Attendance } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, asyncHandler, USER_FIELDS } = require('../utils/helpers');
const { userScope, teamUserIds } = require('../utils/scopes');
const { addReviewRoute } = require('../utils/review');
const { notify } = require('../utils/notify');
const { logActivity } = require('../utils/activity');

const router = express.Router();
const TYPES = { Casual: 'casual', Sick: 'sick', Earned: 'earned' };

// Count Mon-Fri days between two dates (inclusive)
function weekdays(from, to) {
  let n = 0;
  for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) if (d.getDay() !== 0 && d.getDay() !== 6) n++;
  return n;
}
async function balanceFor(companyId, userId) {
  const company = await Company.findById(companyId).select('settings').lean();
  const year = new Date().getFullYear();
  const leaves = await Leave.find({ companyId, user: userId, status: { $in: ['Approved', 'Pending'] }, from: { $gte: new Date(year, 0, 1), $lte: new Date(year, 11, 31, 23, 59) } }).lean();
  const out = {};
  Object.entries(TYPES).forEach(([type, key]) => {
    const total = company.settings.leavePolicy[key];
    const used = leaves.filter((l) => l.type === type && l.status === 'Approved').reduce((s, l) => s + l.days, 0);
    const pending = leaves.filter((l) => l.type === type && l.status === 'Pending').reduce((s, l) => s + l.days, 0);
    out[type] = { total, used, pending, remaining: total - used - pending };
  });
  return out;
}

router.get('/balance', asyncHandler(async (req, res) => {
  const userId = req.query.user || req.user._id;
  const team = await teamUserIds(req);
  if (team && !team.includes(String(userId))) throw new ApiError(403, 'You can only view your own team');
  res.json(await balanceFor(req.companyId, userId));
}));

// Apply for leave (always for yourself)
router.post('/', asyncHandler(async (req, res) => {
  const { type, from, to, reason } = req.body;
  if (!TYPES[type]) throw new ApiError(400, 'Leave type must be Casual, Sick or Earned');
  const f = new Date(from), t = new Date(to);
  if (isNaN(f) || isNaN(t)) throw new ApiError(400, 'Please choose valid dates');
  f.setHours(0, 0, 0, 0); t.setHours(23, 59, 59, 999);
  if (t < f) throw new ApiError(400, 'End date cannot be before start date');
  const days = weekdays(f, t);
  if (days < 1) throw new ApiError(400, 'Selected dates only contain weekends');
  if (!String(reason || '').trim()) throw new ApiError(400, 'Please give a reason');
  const overlap = await Leave.exists({ companyId: req.companyId, user: req.user._id, status: { $in: ['Pending', 'Approved'] }, from: { $lte: t }, to: { $gte: f } });
  if (overlap) throw new ApiError(400, 'You already have a leave request for these dates');
  const bal = await balanceFor(req.companyId, req.user._id);
  if (days > bal[type].remaining) throw new ApiError(400, `Not enough ${type} leave balance. Remaining: ${bal[type].remaining} day(s)`);
  const leave = await Leave.create({ companyId: req.companyId, user: req.user._id, type, from: f, to: t, days, reason: String(reason).slice(0, 500), isDemo: !!req.user.isDemo });
  const me = await User.findById(req.user._id).select('reportingManager').lean();
  let approvers = me.reportingManager ? [me.reportingManager] : await User.find({ companyId: req.companyId, role: 'admin', status: 'active' }).distinct('_id');
  await notify(req.companyId, approvers, { title: 'New leave request', message: `${req.user.name} applied for ${days} day(s) of ${type} leave`, type: 'leave', link: '/leaves' }, req.user._id, !!req.user.isDemo);
  await logActivity(req, 'create', 'Leave', leave._id, `${req.user.name} applied for ${days} day(s) of ${type} leave`);
  await leave.populate('user', USER_FIELDS);
  res.status(201).json(leave);
}));

// Cancel your own pending request
router.put('/:id/cancel', asyncHandler(async (req, res) => {
  const leave = await Leave.findOne({ _id: req.params.id, companyId: req.companyId, user: req.user._id });
  if (!leave) throw new ApiError(404, 'Leave not found');
  if (leave.status !== 'Pending') throw new ApiError(400, 'Only pending requests can be cancelled');
  leave.status = 'Cancelled';
  await leave.save();
  await logActivity(req, 'update', 'Leave', leave._id, `${req.user.name} cancelled a leave request`);
  res.json(leave);
}));

addReviewRoute(router, Leave, { label: 'Leave', pending: 'Pending' });

router.use(
  '/',
  crud(Leave, {
    label: 'Leave',
    titleField: 'type',
    searchFields: ['reason', 'type'],
    filterFields: ['status', 'type', 'user'],
    dateField: 'from',
    populate: [{ path: 'user', select: USER_FIELDS }, { path: 'reviewedBy', select: 'name' }],
    roles: { list: ALL, read: ALL, create: [], update: [], remove: [] },
    scope: (req) => userScope(req, 'user'),
    log: false,
  })
);
router.balanceFor = balanceFor;
module.exports = router;
