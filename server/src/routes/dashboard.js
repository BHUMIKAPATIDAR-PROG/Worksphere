const express = require('express');
const { User, Project, Task, Meeting, Leave, Expense, Timesheet, Attendance, ActivityLog, Announcement, Notification, Department } = require('../models');
const { asyncHandler, dateKey, monthKey, addDays, startOfDay, USER_FIELDS } = require('../utils/helpers');
const { myProjectIds, teamUserIds, projectScope, taskScope } = require('../utils/scopes');
const { ApiError } = require('../utils/helpers');
const { progressFor, countBy } = require('../utils/stats');
const leavesRouter = require('./leaves');

const router = express.Router();
const grp = (field) => ({ $group: { _id: `$${field}`, n: { $sum: 1 } } });

router.get('/', asyncHandler(async (req, res) => {
  const cid = req.companyId, me = req.user._id, now = new Date();
  const role = req.user.role;
  const announcements = await Announcement.find({ companyId: cid }).sort('-pinned -createdAt').limit(3).populate('author', 'name').lean();
  const unread = await Notification.countDocuments({ companyId: cid, user: me, read: false });

  if (role === 'admin') {
    const [employees, projectRows, taskRows, overdue, upcoming, nextMeetings, pendingLeaves, pendingExpenses, pendingTimesheets, presentToday, activity, deptRows, done7] = await Promise.all([
      User.countDocuments({ companyId: cid, status: 'active' }),
      Project.aggregate([{ $match: { companyId: cid } }, grp('status')]),
      Task.aggregate([{ $match: { companyId: cid } }, grp('status')]),
      Task.countDocuments({ companyId: cid, status: { $ne: 'completed' }, dueDate: { $lt: now } }),
      Meeting.countDocuments({ companyId: cid, end: { $gte: now } }),
      Meeting.find({ companyId: cid, end: { $gte: now } }).sort('start').limit(4).populate('organizer', USER_FIELDS).lean(),
      Leave.countDocuments({ companyId: cid, status: 'Pending' }),
      Expense.countDocuments({ companyId: cid, status: 'Pending' }),
      Timesheet.countDocuments({ companyId: cid, status: 'Submitted' }),
      Attendance.countDocuments({ companyId: cid, date: dateKey(), status: { $in: ['Present', 'Late', 'Half-day'] } }),
      ActivityLog.find({ companyId: cid }).sort('-createdAt').limit(8).populate('user', USER_FIELDS).lean(),
      User.aggregate([{ $match: { companyId: cid, status: 'active' } }, grp('department')]),
      Task.aggregate([{ $match: { companyId: cid, completedAt: { $gte: startOfDay(addDays(now, -6)) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, n: { $sum: 1 } } }]),
    ]);
    const activeProjects = await Project.find({ companyId: cid, status: { $in: ['Planning', 'In Progress', 'Review'] } }).sort('deadline').limit(6).populate('client', 'name').populate('manager', USER_FIELDS).lean();
    const aProg = await progressFor(cid, activeProjects.map((x) => x._id));
    activeProjects.forEach((x) => { Object.assign(x, aProg[String(x._id)] || { total: 0, done: 0, progress: 0 }); });
    const depts = await Department.find({ companyId: cid }).select('name').lean();
    const dMap = Object.fromEntries(depts.map((d) => [String(d._id), d.name]));
    const p = countBy(projectRows), t = countBy(taskRows), d7 = countBy(done7);
    const last7 = Array.from({ length: 7 }, (_, i) => { const d = addDays(now, i - 6); return { date: dateKey(d), label: d.toLocaleDateString('en-IN', { weekday: 'short' }), completed: d7[dateKey(d)] || 0 }; });
    return res.json({
      role, unread, announcements,
      stats: {
        employees, activeProjects: (p['In Progress'] || 0) + (p['Review'] || 0) + (p['Planning'] || 0), completedProjects: p.Completed || 0,
        pendingTasks: (t.todo || 0) + (t.in_progress || 0) + (t.review || 0), inProgressTasks: t.in_progress || 0, overdueTasks: overdue, upcomingMeetings: upcoming,
        pendingLeaves, pendingExpenses, pendingTimesheets, presentToday,
      },
      projectsByStatus: ['Planning', 'In Progress', 'Review', 'Completed', 'On Hold'].map((s) => ({ name: s, value: p[s] || 0 })),
      tasksByStatus: [['todo', 'To Do'], ['in_progress', 'In Progress'], ['review', 'Review'], ['completed', 'Completed']].map(([k, n]) => ({ name: n, value: t[k] || 0 })),
      departments: deptRows.map((r) => ({ name: dMap[String(r._id)] || 'Unassigned', value: r.n })).sort((a, b) => b.value - a.value),
      completedLast7Days: last7, nextMeetings, recentActivity: activity, activeProjects,
    });
  }

  if (role === 'manager') {
    const ids = await myProjectIds(req);
    const team = await teamUserIds(req);
    const [projects, taskRows, overdue, review, pendingLeaves, pendingExpenses, pendingTimesheets, nextMeetings, workload] = await Promise.all([
      Project.find({ _id: { $in: ids } }).sort('deadline').populate('client', 'name').lean(),
      Task.aggregate([{ $match: { companyId: cid, project: { $in: ids } } }, grp('status')]),
      Task.countDocuments({ companyId: cid, project: { $in: ids }, status: { $ne: 'completed' }, dueDate: { $lt: now } }),
      Task.find({ companyId: cid, project: { $in: ids }, status: 'review' }).populate('assignee', USER_FIELDS).populate('project', 'name').limit(6).lean(),
      Leave.countDocuments({ companyId: cid, user: { $in: team }, status: 'Pending' }),
      Expense.countDocuments({ companyId: cid, user: { $in: team }, status: 'Pending' }),
      Timesheet.countDocuments({ companyId: cid, user: { $in: team }, status: 'Submitted' }),
      Meeting.find({ companyId: cid, end: { $gte: now }, $or: [{ organizer: me }, { participants: me }] }).sort('start').limit(4).populate('organizer', USER_FIELDS).lean(),
      Task.aggregate([{ $match: { companyId: cid, project: { $in: ids }, status: { $ne: 'completed' }, assignee: { $ne: null } } }, grp('assignee')]),
    ]);
    const prog = await progressFor(cid, ids);
    projects.forEach((p) => { Object.assign(p, prog[String(p._id)] || { total: 0, done: 0, progress: 0 }); });
    const names = await User.find({ _id: { $in: workload.map((w) => w._id) } }).select('name').lean();
    const nMap = Object.fromEntries(names.map((u) => [String(u._id), u.name]));
    const t = countBy(taskRows);
    return res.json({
      role, unread, announcements,
      stats: {
        myProjects: projects.length, teamSize: team.length - 1, openTasks: (t.todo || 0) + (t.in_progress || 0) + (t.review || 0),
        tasksInReview: t.review || 0, overdueTasks: overdue, pendingApprovals: pendingLeaves + pendingExpenses + pendingTimesheets,
        upcomingMeetings: nextMeetings.length,
      },
      approvals: { leaves: pendingLeaves, expenses: pendingExpenses, timesheets: pendingTimesheets },
      tasksByStatus: [['todo', 'To Do'], ['in_progress', 'In Progress'], ['review', 'Review'], ['completed', 'Completed']].map(([k, n]) => ({ name: n, value: t[k] || 0 })),
      workload: workload.map((w) => ({ name: nMap[String(w._id)] || 'Unknown', value: w.n })).sort((a, b) => b.value - a.value).slice(0, 8),
      projects: projects.slice(0, 6), reviewQueue: review, nextMeetings,
    });
  }

  // employee
  const ids = await myProjectIds(req);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [taskRows, overdue, dueSoon, todayRec, nextMeetings, hours, attMonth, projects, balance] = await Promise.all([
    Task.aggregate([{ $match: { companyId: cid, assignee: me } }, grp('status')]),
    Task.countDocuments({ companyId: cid, assignee: me, status: { $ne: 'completed' }, dueDate: { $lt: now } }),
    Task.find({ companyId: cid, assignee: me, status: { $ne: 'completed' }, dueDate: { $ne: null } }).sort('dueDate').limit(6).populate('project', 'name').lean(),
    Attendance.findOne({ companyId: cid, user: me, date: dateKey() }).lean(),
    Meeting.find({ companyId: cid, end: { $gte: now }, $or: [{ organizer: me }, { participants: me }] }).sort('start').limit(4).populate('organizer', USER_FIELDS).lean(),
    Timesheet.aggregate([{ $match: { companyId: cid, user: me, date: { $gte: monthStart } } }, { $group: { _id: null, h: { $sum: '$hours' } } }]),
    Attendance.find({ companyId: cid, user: me, date: { $gte: `${monthKey()}-01`, $lte: `${monthKey()}-31` } }).lean(),
    Project.find({ _id: { $in: ids } }).select('name code deadline status topic technologies workScope').lean(),
    leavesRouter.balanceFor(cid, me),
  ]);
  const prog = await progressFor(cid, ids);
  projects.forEach((p) => { Object.assign(p, prog[String(p._id)] || { total: 0, done: 0, progress: 0 }); });
  const t = countBy(taskRows);
  res.json({
    role, unread, announcements,
    stats: {
      assignedTasks: Object.values(t).reduce((a, b) => a + b, 0), pendingTasks: (t.todo || 0) + (t.in_progress || 0) + (t.review || 0),
      completedTasks: t.completed || 0, overdueTasks: overdue, hoursThisMonth: hours[0]?.h || 0,
      daysPresent: attMonth.filter((a) => ['Present', 'Late', 'Half-day'].includes(a.status)).length,
    },
    tasksByStatus: [['todo', 'To Do'], ['in_progress', 'In Progress'], ['review', 'Review'], ['completed', 'Completed']].map(([k, n]) => ({ name: n, value: t[k] || 0 })),
    dueSoon, today: todayRec, nextMeetings, projects, leaveBalance: balance,
  });
}));

// ---------------------------------------------------------------------------
// Detail lists behind the dashboard cards (click a number -> see the records).
// Always scoped to the caller's company and role.
// ---------------------------------------------------------------------------
const PERSON = `${USER_FIELDS} phone department joiningDate`;
const PEOPLE_POPULATE = [{ path: 'department', select: 'name' }];

router.get('/details/:kind', asyncHandler(async (req, res) => {
  const { kind } = req.params;
  const filter = String(req.query.filter || '');
  const cid = req.companyId, role = req.user.role, now = new Date();
  const staff = role === 'admin' || role === 'manager';
  const team = await teamUserIds(req); // null = everyone (admin)
  const personScope = team ? { $in: team } : null;

  if (kind === 'employees') {
    if (!staff) throw new ApiError(403, 'You do not have permission to view this list');
    const q = { companyId: cid, status: 'active', ...(personScope ? { _id: personScope } : {}) };
    const rows = await User.find(q).select(PERSON + ' reportingManager').populate(PEOPLE_POPULATE).sort('name').lean();
    return res.json({ kind, total: rows.length, rows });
  }

  if (kind === 'projects') {
    const q = { companyId: cid, ...(projectScope(req) || {}) };
    if (filter === 'active') q.status = { $in: ['Planning', 'In Progress', 'Review'] };
    else if (filter === 'completed') q.status = 'Completed';
    const rows = await Project.find(q).sort('deadline').populate('client', 'name').populate('manager', USER_FIELDS).lean();
    const prog = await progressFor(cid, rows.map((r) => r._id));
    rows.forEach((r) => { Object.assign(r, prog[String(r._id)] || { total: 0, done: 0, progress: 0 }); r.memberCount = (r.members || []).length; delete r.members; delete r.comments; });
    return res.json({ kind, total: rows.length, rows });
  }

  if (kind === 'tasks') {
    const q = { companyId: cid, ...((await taskScope(req)) || {}) };
    if (role === 'employee') { delete q.$or; delete q.project; q.assignee = req.user._id; }
    const and = [];
    if (filter === 'overdue') and.push({ status: { $ne: 'completed' }, dueDate: { $lt: now } });
    else if (filter === 'review') and.push({ status: 'review' });
    else if (filter === 'in_progress') and.push({ status: 'in_progress' });
    else if (filter === 'completed') and.push({ status: 'completed' });
    else if (filter === 'pending' || filter === 'open') and.push({ status: { $in: ['todo', 'in_progress', 'review'] } });
    const rows = await Task.find(and.length ? { $and: [q, ...and] } : q).sort('dueDate').limit(200)
      .populate('project', 'name code').populate({ path: 'assignee', select: PERSON, populate: PEOPLE_POPULATE }).lean();
    return res.json({ kind, total: rows.length, rows });
  }

  if (kind === 'meetings') {
    const q = { companyId: cid, end: { $gte: now } };
    if (role !== 'admin') q.$or = [{ organizer: req.user._id }, { participants: req.user._id }];
    const rows = await Meeting.find(q).sort('start').limit(100).populate('organizer', USER_FIELDS).lean();
    rows.forEach((m) => { m.participantCount = (m.participants || []).length; delete m.participants; });
    return res.json({ kind, total: rows.length, rows });
  }

  if (kind === 'present') {
    if (!staff) throw new ApiError(403, 'You do not have permission to view this list');
    const q = { companyId: cid, date: dateKey(), status: { $in: ['Present', 'Late', 'Half-day'] }, ...(personScope ? { user: personScope } : {}) };
    const rows = await Attendance.find(q).sort('checkIn').populate({ path: 'user', select: PERSON, populate: PEOPLE_POPULATE }).lean();
    const everyone = await User.countDocuments({ companyId: cid, status: 'active', ...(personScope ? { _id: personScope } : {}) });
    return res.json({ kind, total: rows.length, everyone, rows });
  }

  if (kind === 'approvals') {
    if (!staff) throw new ApiError(403, 'You do not have permission to view this list');
    const u = personScope ? { user: personScope } : {};
    const want = (k) => !['leave', 'expense', 'timesheet'].includes(filter) || filter === k;
    const none = Promise.resolve([]);
    const [leaves, expenses, sheets] = await Promise.all([
      !want('leave') ? none : Leave.find({ companyId: cid, status: 'Pending', ...u }).populate({ path: 'user', select: PERSON, populate: PEOPLE_POPULATE }).lean(),
      !want('expense') ? none : Expense.find({ companyId: cid, status: 'Pending', ...u }).populate({ path: 'user', select: PERSON, populate: PEOPLE_POPULATE }).lean(),
      !want('timesheet') ? none : Timesheet.find({ companyId: cid, status: 'Submitted', ...u }).populate({ path: 'user', select: PERSON, populate: PEOPLE_POPULATE }).populate('project', 'name').lean(),
    ]);
    const rows = [
      ...leaves.map((l) => ({ _id: l._id, type: 'Leave', link: '/leaves', user: l.user, summary: `${l.type} leave · ${l.days} day(s)`, date: l.from })),
      ...expenses.map((x) => ({ _id: x._id, type: 'Expense', link: '/expenses', user: x.user, summary: `${x.title} · ₹${x.amount}`, date: x.date })),
      ...sheets.map((t) => ({ _id: t._id, type: 'Timesheet', link: '/timesheets', user: t.user, summary: `${t.hours}h · ${t.project?.name || ''}`, date: t.date })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));
    return res.json({ kind, total: rows.length, rows });
  }

  throw new ApiError(404, 'Unknown dashboard list');
}));
module.exports = router;
