const { Task, Project, User } = require('../models');
const { crud } = require('../utils/crud');
const { ApiError, asyncHandler, USER_FIELDS } = require('../utils/helpers');
const { notify } = require('../utils/notify');
const { logActivity } = require('../utils/activity');
const { myProjectIds } = require('../utils/scopes');

const STAFF_FIELDS = ['title', 'description', 'project', 'assignee', 'status', 'priority', 'dueDate', 'estimatedHours', 'actualHours'];
const isAssignee = (req, t) => t.assignee && String(t.assignee) === String(req.user._id);
const label = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', completed: 'Completed' };

const router = crud(Task, {
  label: 'Task',
  titleField: 'title',
  searchFields: ['title', 'description'],
  filterFields: ['project', 'status', 'priority', 'assignee'],
  dateField: 'dueDate',
  populate: [{ path: 'assignee', select: USER_FIELDS }, { path: 'project', select: 'name code manager' }, { path: 'createdBy', select: 'name' }, { path: 'comments.user', select: USER_FIELDS }],
  roles: { create: ['admin', 'manager'], update: ['admin', 'manager', 'employee'], remove: ['admin', 'manager'] },
  allowed: STAFF_FIELDS,
  refs: { project: Project, assignee: User },
  // admin: all; manager: tasks of projects they manage/belong to; employee: own tasks + tasks of projects they belong to
  async scope(req) {
    if (req.user.role === 'admin') return null;
    const ids = await myProjectIds(req);
    if (req.user.role === 'manager') return { project: { $in: ids } };
    return { $or: [{ assignee: req.user._id }, { project: { $in: ids } }] };
  },
  async extraFilters(req) {
    const out = [];
    if (req.query.overdue === 'true') out.push({ dueDate: { $lt: new Date() }, status: { $ne: 'completed' } });
    return out;
  },
  async canModify(req, doc) {
    if (req.user.role === 'admin') return true;
    if (req.user.role === 'manager') return (await myProjectIds(req)).map(String).includes(String(doc.project));
    return isAssignee(req, doc) && doc.status !== 'completed'; // employee: only own, unfinished tasks
  },
  allowedUpdate: (req) => (req.user.role === 'employee' ? ['status', 'actualHours'] : STAFF_FIELDS),
  async canDelete(req, doc) {
    if (req.user.role === 'admin') return true;
    return (await myProjectIds(req)).map(String).includes(String(doc.project));
  },
  defaults: (req) => ({ createdBy: req.user._id }),
  async beforeCreate(req, data) {
    if (!data.title || !data.project) throw new ApiError(400, 'Task title and project are required');
    if (req.user.role === 'manager' && !(await myProjectIds(req)).map(String).includes(String(data.project))) throw new ApiError(403, 'You can only add tasks to your own projects');
    if (data.status === 'completed') data.completedAt = new Date();
  },
  async afterCreate(req, doc) {
    await notify(req.companyId, [doc.assignee], { title: 'New task assigned', message: `${req.user.name} assigned you "${doc.title}"`, type: 'task', link: `/projects/${doc.project}` }, req.user._id, !!req.user.isDemo);
  },
  async beforeUpdate(req, data, doc) {
    if (data.status && !['todo', 'in_progress', 'review', 'completed'].includes(data.status)) throw new ApiError(400, 'Invalid status');
    if (req.user.role === 'employee' && data.status === 'completed') throw new ApiError(403, 'Only a manager can approve and complete a task. Move it to Review instead');
    if (data.actualHours !== undefined && Number(data.actualHours) < 0) throw new ApiError(400, 'Hours cannot be negative');
    if (data.project && req.user.role === 'manager' && !(await myProjectIds(req)).map(String).includes(String(data.project))) throw new ApiError(403, 'You can only move tasks inside your own projects');
    if (data.status === 'completed' && doc.status !== 'completed') data.completedAt = new Date();
    if (data.status && data.status !== 'completed' && doc.status === 'completed') data.completedAt = null;
  },
  async afterUpdate(req, doc, before) {
    const demo = !!req.user.isDemo;
    if (String(before.assignee || '') !== String(doc.assignee || '')) {
      await notify(req.companyId, [doc.assignee], { title: 'New task assigned', message: `${req.user.name} assigned you "${doc.title}"`, type: 'task', link: `/projects/${doc.project}` }, req.user._id, demo);
    }
    if (before.status !== doc.status) {
      if (doc.status === 'review') {
        const project = await Project.findById(doc.project).select('manager').lean();
        await notify(req.companyId, [project?.manager], { title: 'Task ready for review', message: `${req.user.name} moved "${doc.title}" to Review`, type: 'task', link: `/projects/${doc.project}` }, req.user._id, demo);
      } else {
        await notify(req.companyId, [doc.assignee], { title: 'Task status changed', message: `"${doc.title}" is now ${label[doc.status]}`, type: 'task', link: `/projects/${doc.project}` }, req.user._id, demo);
      }
    }
  },
});

router.post('/:id/comments', asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) throw new ApiError(400, 'Comment cannot be empty');
  const filter = { _id: req.params.id, companyId: req.companyId };
  if (req.user.role !== 'admin') {
    const ids = await myProjectIds(req);
    filter.$or = [{ assignee: req.user._id }, { project: { $in: ids } }];
  }
  const task = await Task.findOne(filter);
  if (!task) throw new ApiError(404, 'Task not found');
  task.comments.push({ user: req.user._id, text: text.slice(0, 1000) });
  await task.save();
  await notify(req.companyId, [task.assignee], { title: 'New comment on your task', message: `${req.user.name}: ${text.slice(0, 80)}`, type: 'task', link: `/projects/${task.project}` }, req.user._id, !!req.user.isDemo);
  await logActivity(req, 'create', 'Comment', task._id, `${req.user.name} commented on task "${task.title}"`);
  await task.populate('comments.user', USER_FIELDS);
  res.status(201).json(task.comments);
}));

module.exports = router;
