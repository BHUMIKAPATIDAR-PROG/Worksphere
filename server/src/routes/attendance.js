const express = require('express');
const { Attendance, Leave, User, Company } = require('../models');
const { authorize } = require('../middleware/auth');
const { ApiError, asyncHandler, dateKey, monthKey, USER_FIELDS } = require('../utils/helpers');
const { teamUserIds } = require('../utils/scopes');
const { logActivity } = require('../utils/activity');

const router = express.Router();
const toMin = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + m; };
const round2 = (n) => Math.round(n * 100) / 100;
const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;

async function ensureTeam(req, userId) {
  const team = await teamUserIds(req);
  if (team && !team.includes(String(userId))) throw new ApiError(403, 'You can only view your own team');
}
function parseMonth(m) {
  const key = /^\d{4}-\d{2}$/.test(m || '') ? m : monthKey();
  const [y, mo] = key.split('-').map(Number);
  return { key, y, mo, first: new Date(y, mo - 1, 1), last: new Date(y, mo, 0) };
}

// Today's record for the logged in user
router.get('/today', asyncHandler(async (req, res) => {
  const company = await Company.findById(req.companyId).select('settings').lean();
  const record = await Attendance.findOne({ companyId: req.companyId, user: req.user._id, date: dateKey() }).lean();
  res.json({ record, date: dateKey(), settings: company.settings });
}));

router.post('/check-in', asyncHandler(async (req, res) => {
  const date = dateKey();
  if (await Attendance.exists({ companyId: req.companyId, user: req.user._id, date })) throw new ApiError(400, 'You have already checked in today');
  const onLeave = await Leave.exists({ companyId: req.companyId, user: req.user._id, status: 'Approved', from: { $lte: new Date() }, to: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } });
  if (onLeave) throw new ApiError(400, 'You are on approved leave today');
  const company = await Company.findById(req.companyId).select('settings').lean();
  const now = new Date();
  const late = now.getHours() * 60 + now.getMinutes() > toMin(company.settings.lateAfter);
  const record = await Attendance.create({ companyId: req.companyId, user: req.user._id, date, checkIn: now, status: late ? 'Late' : 'Present', isDemo: !!req.user.isDemo });
  await logActivity(req, 'check-in', 'Attendance', record._id, `${req.user.name} checked in${late ? ' (late)' : ''}`);
  res.status(201).json(record);
}));

router.post('/check-out', asyncHandler(async (req, res) => {
  const record = await Attendance.findOne({ companyId: req.companyId, user: req.user._id, date: dateKey() });
  if (!record || !record.checkIn) throw new ApiError(400, 'Please check in first');
  if (record.checkOut) throw new ApiError(400, 'You have already checked out today');
  record.checkOut = new Date();
  record.workHours = round2((record.checkOut - record.checkIn) / 36e5);
  if (record.workHours < 4) record.status = 'Half-day';
  await record.save();
  await logActivity(req, 'check-out', 'Attendance', record._id, `${req.user.name} checked out (${record.workHours} h)`);
  res.json(record);
}));

// Paginated list (admin: all, manager: team, employee: own)
router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 200);
  const and = [{ companyId: req.companyId }];
  const team = await teamUserIds(req);
  if (team) and.push({ user: { $in: team } });
  if (req.query.user && req.query.user !== 'all') { await ensureTeam(req, req.query.user); and.push({ user: req.query.user }); }
  if (req.query.status && req.query.status !== 'all') and.push({ status: req.query.status });
  if (req.query.date) and.push({ date: req.query.date });
  if (req.query.month) { const m = parseMonth(req.query.month); and.push({ date: { $gte: `${m.key}-01`, $lte: `${m.key}-31` } }); }
  const filter = { $and: and };
  const [data, total] = await Promise.all([
    Attendance.find(filter).sort('-date -checkIn').skip((page - 1) * limit).limit(limit).populate('user', USER_FIELDS).lean(),
    Attendance.countDocuments(filter),
  ]);
  res.json({ data, total, page, pages: Math.max(Math.ceil(total / limit), 1), limit });
}));

// Month calendar for one user
router.get('/calendar', asyncHandler(async (req, res) => {
  const userId = req.query.user || req.user._id;
  await ensureTeam(req, userId);
  const m = parseMonth(req.query.month);
  const [records, leaves] = await Promise.all([
    Attendance.find({ companyId: req.companyId, user: userId, date: { $gte: `${m.key}-01`, $lte: `${m.key}-31` } }).lean(),
    Leave.find({ companyId: req.companyId, user: userId, status: 'Approved', from: { $lte: m.last }, to: { $gte: m.first } }).lean(),
  ]);
  const byDate = Object.fromEntries(records.map((r) => [r.date, r]));
  const today = dateKey();
  const days = [];
  for (let d = 1; d <= m.last.getDate(); d++) {
    const date = new Date(m.y, m.mo - 1, d);
    const key = dateKey(date);
    const rec = byDate[key];
    const onLeave = leaves.some((l) => date >= new Date(new Date(l.from).setHours(0, 0, 0, 0)) && date <= l.to);
    let status = null;
    if (rec) status = rec.status;
    else if (onLeave) status = 'On Leave';
    else if (isWeekend(date)) status = 'Weekend';
    else if (key < today) status = 'Absent';
    days.push({ date: key, day: d, weekday: date.getDay(), status, checkIn: rec?.checkIn, checkOut: rec?.checkOut, workHours: rec?.workHours || 0 });
  }
  res.json({ month: m.key, days });
}));

// Team summary for a month (admin/manager) used by reports
router.get('/summary', authorize('admin', 'manager'), asyncHandler(async (req, res) => {
  const m = parseMonth(req.query.month);
  const team = await teamUserIds(req);
  const userFilter = { companyId: req.companyId, status: 'active', role: { $ne: 'superadmin' } };
  if (team) userFilter._id = { $in: team };
  const users = await User.find(userFilter).select(USER_FIELDS).lean();
  const ids = users.map((u) => u._id);
  const [records, leaves] = await Promise.all([
    Attendance.find({ companyId: req.companyId, user: { $in: ids }, date: { $gte: `${m.key}-01`, $lte: `${m.key}-31` } }).lean(),
    Leave.find({ companyId: req.companyId, user: { $in: ids }, status: 'Approved', from: { $lte: m.last }, to: { $gte: m.first } }).lean(),
  ]);
  const today = new Date();
  const endDay = m.key === monthKey(today) ? today.getDate() - 1 : m.last.getDate();
  const rows = users.map((u) => {
    const mine = records.filter((r) => String(r.user) === String(u._id));
    const present = mine.filter((r) => r.status === 'Present').length;
    const late = mine.filter((r) => r.status === 'Late').length;
    const half = mine.filter((r) => r.status === 'Half-day').length;
    const hours = round2(mine.reduce((s, r) => s + (r.workHours || 0), 0));
    let leave = 0, absent = 0;
    const myLeaves = leaves.filter((l) => String(l.user) === String(u._id));
    for (let d = 1; d <= endDay; d++) {
      const date = new Date(m.y, m.mo - 1, d);
      if (isWeekend(date) || mine.some((r) => r.date === dateKey(date))) continue;
      if (myLeaves.some((l) => date >= new Date(new Date(l.from).setHours(0, 0, 0, 0)) && date <= l.to)) leave++;
      else absent++;
    }
    return { user: u, present, late, halfDay: half, leave, absent, hours };
  });
  res.json({ month: m.key, rows });
}));

// Manual correction (admin/manager) - upsert a record for a team member
router.post('/mark', authorize('admin', 'manager'), asyncHandler(async (req, res) => {
  const { user, date, status } = req.body;
  if (!user || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new ApiError(400, 'User and a valid date are required');
  if (!['Present', 'Absent', 'Half-day', 'Late', 'On Leave'].includes(status)) throw new ApiError(400, 'Invalid status');
  await ensureTeam(req, user);
  if (!(await User.exists({ _id: user, companyId: req.companyId }))) throw new ApiError(404, 'Employee not found');
  const rec = await Attendance.findOneAndUpdate(
    { companyId: req.companyId, user, date },
    { $set: { status }, $setOnInsert: { isDemo: !!req.user.isDemo } },
    { upsert: true, new: true, runValidators: true }
  );
  await logActivity(req, 'update', 'Attendance', rec._id, `${req.user.name} marked attendance ${status} for ${date}`);
  res.json(rec);
}));

module.exports = router;
