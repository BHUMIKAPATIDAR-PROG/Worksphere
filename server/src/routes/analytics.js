const express = require('express');
const { User, Project, Task, Attendance, Expense, Timesheet, Leave, Department, Feedback, Goal } = require('../models');
const { asyncHandler, monthKey, USER_FIELDS } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');
const { myProjectIds, teamUserIds } = require('../utils/scopes');
const { progressFor } = require('../utils/stats');

const router = express.Router();
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const lastMonths = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (n - 1 - i), 1); d.setHours(0, 0, 0, 0); return d; });

// Company analytics (admin = whole company, manager = own projects/team)
router.get('/', authorize('admin', 'manager'), asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const months = lastMonths(6);
  const from = months[0];
  const team = await teamUserIds(req);
  const projectIds = req.user.role === 'admin' ? (await Project.find({ companyId: cid }).distinct('_id')) : await myProjectIds(req);
  const taskMatch = { companyId: cid, project: { $in: projectIds } };

  const [created, completed, projects, tasksPerUser, attendance, expenses, hours, leaves, userDocs] = await Promise.all([
    Task.aggregate([{ $match: { ...taskMatch, createdAt: { $gte: from } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, n: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { ...taskMatch, completedAt: { $gte: from } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$completedAt' } }, n: { $sum: 1 } } }]),
    Project.find({ _id: { $in: projectIds } }).select('name status deadline').lean(),
    Task.aggregate([{ $match: { ...taskMatch, assignee: { $ne: null } } }, { $group: { _id: '$assignee', assigned: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
      onTime: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'completed'] }, { $lte: ['$completedAt', { $add: ['$dueDate', 86399999] }] }] }, 1, 0] } } } }]),
    Attendance.aggregate([{ $match: { companyId: cid, ...(team ? { user: { $in: team.map((i) => new (require('mongoose').Types.ObjectId)(i)) } } : {}), date: { $gte: `${monthKey(from)}-01` } } },
      { $group: { _id: { m: { $substr: ['$date', 0, 7] }, ok: { $in: ['$status', ['Present', 'Late', 'Half-day']] } }, n: { $sum: 1 } } }]),
    Expense.aggregate([{ $match: { companyId: cid, status: 'Approved', ...(team ? { user: { $in: team.map((i) => new (require('mongoose').Types.ObjectId)(i)) } } : {}) } }, { $group: { _id: '$category', amount: { $sum: '$amount' } } }]),
    Timesheet.aggregate([{ $match: { companyId: cid, project: { $in: projectIds }, status: { $in: ['Approved', 'Submitted'] } } }, { $group: { _id: '$project', hours: { $sum: '$hours' } } }]),
    Leave.aggregate([{ $match: { companyId: cid, status: 'Approved', ...(team ? { user: { $in: team.map((i) => new (require('mongoose').Types.ObjectId)(i)) } } : {}) } }, { $group: { _id: '$type', days: { $sum: '$days' } } }]),
    User.find({ companyId: cid, status: 'active', ...(team ? { _id: { $in: team } } : {}) }).select(USER_FIELDS + ' department').lean(),
  ]);
  const cMap = Object.fromEntries(created.map((r) => [r._id, r.n])), dMap = Object.fromEntries(completed.map((r) => [r._id, r.n]));
  const taskTrend = months.map((d) => ({ month: MONTHS[d.getMonth()], created: cMap[monthKey(d)] || 0, completed: dMap[monthKey(d)] || 0 }));
  const attTrend = months.map((d) => {
    const k = monthKey(d);
    const ok = attendance.find((a) => a._id.m === k && a._id.ok)?.n || 0, bad = attendance.find((a) => a._id.m === k && !a._id.ok)?.n || 0;
    return { month: MONTHS[d.getMonth()], rate: ok + bad ? Math.round((ok / (ok + bad)) * 100) : 0 };
  });
  const prog = await progressFor(cid, projectIds);
  const pNames = Object.fromEntries(projects.map((p) => [String(p._id), p.name]));
  const uMap = Object.fromEntries(userDocs.map((u) => [String(u._id), u]));
  const depts = await Department.find({ companyId: cid }).select('name').lean();
  const deptMap = Object.fromEntries(depts.map((d) => [String(d._id), d.name]));
  const headcount = {};
  userDocs.forEach((u) => { const n = deptMap[String(u.department)] || 'Unassigned'; headcount[n] = (headcount[n] || 0) + 1; });
  res.json({
    taskTrend, attendanceTrend: attTrend,
    projectProgress: projects.map((p) => ({ name: p.name, status: p.status, progress: prog[String(p._id)]?.progress || 0, tasks: prog[String(p._id)]?.total || 0 })),
    productivity: tasksPerUser.filter((t) => uMap[String(t._id)]).map((t) => ({ user: uMap[String(t._id)], assigned: t.assigned, completed: t.completed, onTimePct: t.completed ? Math.round((t.onTime / t.completed) * 100) : 0 })).sort((a, b) => b.completed - a.completed).slice(0, 10),
    expensesByCategory: expenses.map((e) => ({ name: e._id, value: e.amount })),
    hoursByProject: hours.map((h) => ({ name: pNames[String(h._id)] || 'Unknown', value: Math.round(h.hours * 10) / 10 })).sort((a, b) => b.value - a.value).slice(0, 8),
    leavesByType: leaves.map((l) => ({ name: l._id, value: l.days })),
    headcountByDepartment: Object.entries(headcount).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
  });
}));

/**
 * Performance is CALCULATED from real task data:
 *   completionRate = completed / assigned (tasks due in the month)
 *   onTimeRate     = completed on or before dueDate / completed
 *   rating         = average manager feedback (1-5) for the month
 *   score          = 50% completion + 30% on-time + 20% rating (rating scaled to 100)
 */
router.get('/performance', asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : monthKey();
  const [y, m] = month.split('-').map(Number);
  const start = new Date(y, m - 1, 1), end = new Date(y, m, 1);
  const team = await teamUserIds(req);
  const users = await User.find({ companyId: cid, status: 'active', role: { $ne: 'superadmin' }, ...(team ? { _id: { $in: team } } : {}) }).select(USER_FIELDS).lean();
  const ids = users.map((u) => u._id);
  const [tasks, feedback, goals] = await Promise.all([
    Task.find({ companyId: cid, assignee: { $in: ids }, dueDate: { $gte: start, $lt: end } }).select('assignee status completedAt dueDate').lean(),
    Feedback.find({ companyId: cid, user: { $in: ids }, month }).lean(),
    Goal.find({ companyId: cid, user: { $in: ids } }).lean(),
  ]);
  const rows = users.map((u) => {
    const mine = tasks.filter((t) => String(t.assignee) === String(u._id));
    const done = mine.filter((t) => t.status === 'completed');
    const onTime = done.filter((t) => t.completedAt && t.completedAt <= new Date(new Date(t.dueDate).getTime() + 864e5 - 1));
    const fb = feedback.filter((f) => String(f.user) === String(u._id));
    const myGoals = goals.filter((g) => String(g.user) === String(u._id));
    const completionRate = mine.length ? Math.round((done.length / mine.length) * 100) : null;
    const onTimeRate = done.length ? Math.round((onTime.length / done.length) * 100) : null;
    const rating = fb.length ? Math.round((fb.reduce((s, f) => s + f.rating, 0) / fb.length) * 10) / 10 : null;
    const parts = [[completionRate, 0.5], [onTimeRate, 0.3], [rating !== null ? rating * 20 : null, 0.2]].filter(([v]) => v !== null);
    const weight = parts.reduce((s, [, w]) => s + w, 0);
    const score = weight ? Math.round(parts.reduce((s, [v, w]) => s + v * w, 0) / weight) : null;
    return { user: u, assigned: mine.length, completed: done.length, completionRate, onTimeRate, rating, goalsAvg: myGoals.length ? Math.round(myGoals.reduce((s, g) => s + g.progress, 0) / myGoals.length) : null, score };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  res.json({ month, rows });
}));
module.exports = router;
