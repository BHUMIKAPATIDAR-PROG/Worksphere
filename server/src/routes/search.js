const express = require('express');
const { User, Project, Task, Document, Announcement } = require('../models');
const { asyncHandler, escapeRegex, USER_FIELDS } = require('../utils/helpers');
const { projectScope, taskScope, myProjectIds } = require('../utils/scopes');

const router = express.Router();
// Global search across modules. Every query is limited to the caller's company AND to what that role may see.
router.get('/', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ users: [], projects: [], tasks: [], documents: [], announcements: [] });
  const rx = new RegExp(escapeRegex(q.slice(0, 60)), 'i');
  const cid = req.companyId;
  const withScope = async (cond, scope) => ({ $and: [{ companyId: cid }, cond, ...(scope ? [scope] : [])] });
  const ids = await myProjectIds(req);
  const docScope = req.user.role === 'admin' ? null : { $or: [{ uploadedBy: req.user._id }, { visibility: { $in: req.user.role === 'manager' ? ['all', 'managers'] : ['all'] }, $or: [{ project: null }, { project: { $in: ids } }] }] };
  const [users, projects, tasks, documents, announcements] = await Promise.all([
    User.find(await withScope({ status: 'active', $or: [{ name: rx }, { email: rx }, { empId: rx }, { designation: rx }, { skills: rx }] })).select(USER_FIELDS).limit(5).lean(),
    Project.find(await withScope({ $or: [{ name: rx }, { code: rx }, { description: rx }] }, projectScope(req))).select('name code status').limit(5).lean(),
    Task.find(await withScope({ $or: [{ title: rx }, { description: rx }] }, await taskScope(req))).select('title status project').populate('project', 'name').limit(5).lean(),
    Document.find(await withScope({ $or: [{ title: rx }, { originalName: rx }] }, docScope)).select('title category').limit(5).lean(),
    Announcement.find(await withScope({ $or: [{ title: rx }, { body: rx }] })).select('title category').limit(5).lean(),
  ]);
  res.json({ users, projects, tasks, documents, announcements });
}));
module.exports = router;
