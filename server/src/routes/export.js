const express = require('express');
const { User, Project, Task, Attendance, Leave, Expense, Timesheet } = require('../models');
const { asyncHandler, ApiError } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');
const { userScope, projectScope, taskScope } = require('../utils/scopes');

const router = express.Router();
const esc = (v) => { const s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const d = (x) => (x ? new Date(x).toISOString().slice(0, 10) : '');

const EXPORTS = {
  employees: { cols: ['EmpID', 'Name', 'Email', 'Designation', 'Department', 'Role', 'Status', 'Joined'], scope: () => null, async rows(req, f) {
    const list = await User.find(f).populate('department', 'name').sort('empId').lean();
    return list.map((u) => [u.empId, u.name, u.email, u.designation, u.department?.name, u.role, u.status, d(u.joiningDate)]); } },
  projects: { cols: ['Code', 'Name', 'Status', 'Priority', 'Manager', 'Start', 'Deadline', 'Budget'], scope: (req) => projectScope(req), async rows(req, f) {
    const list = await Project.find(f).populate('manager', 'name').lean();
    return list.map((p) => [p.code, p.name, p.status, p.priority, p.manager?.name, d(p.startDate), d(p.deadline), p.budget]); } },
  tasks: { cols: ['Title', 'Project', 'Assignee', 'Status', 'Priority', 'Due', 'Est Hours', 'Actual Hours'], scope: (req) => taskScope(req), async rows(req, f) {
    const list = await Task.find(f).populate('project', 'name').populate('assignee', 'name').lean();
    return list.map((t) => [t.title, t.project?.name, t.assignee?.name, t.status, t.priority, d(t.dueDate), t.estimatedHours, t.actualHours]); } },
  attendance: { cols: ['Date', 'Employee', 'Check In', 'Check Out', 'Hours', 'Status'], scope: (req) => userScope(req, 'user'), async rows(req, f) {
    const list = await Attendance.find(f).populate('user', 'name').sort('-date').lean();
    return list.map((a) => [a.date, a.user?.name, a.checkIn ? new Date(a.checkIn).toLocaleTimeString('en-IN') : '', a.checkOut ? new Date(a.checkOut).toLocaleTimeString('en-IN') : '', a.workHours, a.status]); } },
  leaves: { cols: ['Employee', 'Type', 'From', 'To', 'Days', 'Status', 'Reason'], scope: (req) => userScope(req, 'user'), async rows(req, f) {
    const list = await Leave.find(f).populate('user', 'name').sort('-from').lean();
    return list.map((l) => [l.user?.name, l.type, d(l.from), d(l.to), l.days, l.status, l.reason]); } },
  expenses: { cols: ['Date', 'Employee', 'Title', 'Category', 'Amount (INR)', 'Status'], scope: (req) => userScope(req, 'user'), async rows(req, f) {
    const list = await Expense.find(f).populate('user', 'name').sort('-date').lean();
    return list.map((e) => [d(e.date), e.user?.name, e.title, e.category, e.amount, e.status]); } },
  timesheets: { cols: ['Date', 'Employee', 'Project', 'Hours', 'Status', 'Description'], scope: (req) => userScope(req, 'user'), async rows(req, f) {
    const list = await Timesheet.find(f).populate('user', 'name').populate('project', 'name').sort('-date').lean();
    return list.map((t) => [d(t.date), t.user?.name, t.project?.name, t.hours, t.status, t.description]); } },
};

router.get('/:type', authorize('admin', 'manager'), asyncHandler(async (req, res) => {
  const def = EXPORTS[req.params.type];
  if (!def) throw new ApiError(404, `Unknown report. Choose one of: ${Object.keys(EXPORTS).join(', ')}`);
  if (req.params.type === 'employees' && req.user.role !== 'admin') throw new ApiError(403, 'Only admins can export the employee list');
  const scope = await def.scope(req);
  const filter = { $and: [{ companyId: req.companyId }, ...(scope ? [scope] : [])] };
  const rows = await def.rows(req, filter);
  const csv = [def.cols, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="worksphere-${req.params.type}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('﻿' + csv); // BOM so Excel opens UTF-8 correctly
}));
module.exports = router;
