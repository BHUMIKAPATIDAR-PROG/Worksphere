const { Project, Task, User, Client, Document } = require('../models');
const { crud } = require('../utils/crud');
const { ApiError, asyncHandler, USER_FIELDS } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const { logActivity } = require('../utils/activity');

const isStaffOfProject = (req, p) => req.user.role === 'admin' || String(p.manager) === String(req.user._id);

const toList = (v) => (typeof v === 'string' ? v.split(/[,\n]/).map((x) => x.trim()).filter(Boolean) : v);
const normalizeLists = (data) => { ['technologies', 'workScope'].forEach((k) => { if (data[k] !== undefined) data[k] = [...new Set(toList(data[k]) || [])].slice(0, 30); }); };

const router = crud(Project, {
  label: 'Project',
  searchFields: ['name', 'code', 'description', 'topic', 'technologies'],
  filterFields: ['status', 'priority', 'manager', 'client'],
  dateField: 'deadline',
  populate: [{ path: 'client', select: 'name' }, { path: 'manager', select: USER_FIELDS }, { path: 'members', select: USER_FIELDS }, { path: 'comments.user', select: USER_FIELDS }],
  roles: { create: ['admin', 'manager'], update: ['admin', 'manager'], remove: ['admin'] },
  allowed: ['name', 'description', 'topic', 'technologies', 'workScope', 'client', 'manager', 'members', 'status', 'priority', 'startDate', 'deadline', 'budget'],
  refs: { client: Client, manager: User, members: User },
  // admin sees every project; manager/employee see projects they manage or belong to
  scope: (req) => (req.user.role === 'admin' ? null : { $or: [{ manager: req.user._id }, { members: req.user._id }] }),
  canModify: (req, doc) => isStaffOfProject(req, doc),
  async beforeCreate(req, data) {
    normalizeLists(data);
    if (!data.name) throw new ApiError(400, 'Project name is required');
    if (data.startDate && data.deadline && new Date(data.deadline) < new Date(data.startDate)) throw new ApiError(400, 'Deadline cannot be before the start date');
    if (req.user.role === 'manager') data.manager = req.user._id; // managers own what they create
    const count = await Project.countDocuments({ companyId: req.companyId });
    data.code = `PRJ-${String(count + 1).padStart(3, '0')}`;
    data.members = [...new Set([...(data.members || []).map(String), ...(data.manager ? [String(data.manager)] : [])])];
  },
  async afterCreate(req, doc) {
    await notify(req.companyId, doc.members, { title: 'Added to a project', message: `You were added to "${doc.name}"`, type: 'info', link: `/projects/${doc._id}` }, req.user._id, !!req.user.isDemo);
  },
  async beforeUpdate(req, data, doc) {
    normalizeLists(data);
    const start = data.startDate || doc.startDate, end = data.deadline || doc.deadline;
    if (start && end && new Date(end) < new Date(start)) throw new ApiError(400, 'Deadline cannot be before the start date');
    if (req.user.role === 'manager') delete data.manager; // only admin can reassign the project manager
    if (data.members) req._newMembers = data.members.map(String).filter((m) => !doc.members.map(String).includes(m));
  },
  async afterUpdate(req, doc) {
    if (req._newMembers?.length) await notify(req.companyId, req._newMembers, { title: 'Added to a project', message: `You were added to "${doc.name}"`, link: `/projects/${doc._id}` }, req.user._id, !!req.user.isDemo);
  },
  async decorate(req, rows) {
    const agg = await Task.aggregate([
      { $match: { companyId: req.companyId, project: { $in: rows.map((r) => r._id) } } },
      { $group: { _id: '$project', total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          overdue: { $sum: { $cond: [{ $and: [{ $ne: ['$status', 'completed'] }, { $lt: ['$dueDate', new Date()] }] }, 1, 0] } } } },
    ]);
    const map = Object.fromEntries(agg.map((a) => [String(a._id), a]));
    rows.forEach((r) => {
      const a = map[String(r._id)] || { total: 0, done: 0, overdue: 0 };
      r.taskCount = a.total; r.doneCount = a.done; r.overdueCount = a.overdue;
      r.progress = a.total ? Math.round((a.done / a.total) * 100) : 0;
    });
  },
  async afterDelete(req, doc) {
    // cascade: tasks and project documents of this project (same company only)
    await Task.deleteMany({ project: doc._id, companyId: req.companyId });
    await Document.updateMany({ project: doc._id, companyId: req.companyId }, { project: null });
  },
});

// Project discussion comments (any member of the project)
router.post('/:id/comments', asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) throw new ApiError(400, 'Comment cannot be empty');
  const filter = { _id: req.params.id, companyId: req.companyId };
  if (req.user.role !== 'admin') filter.$or = [{ manager: req.user._id }, { members: req.user._id }];
  const project = await Project.findOne(filter);
  if (!project) throw new ApiError(404, 'Project not found');
  project.comments.push({ user: req.user._id, text: text.slice(0, 1000) });
  await project.save();
  await logActivity(req, 'create', 'Comment', project._id, `${req.user.name} commented on project "${project.name}"`);
  await project.populate('comments.user', USER_FIELDS);
  res.status(201).json(project.comments);
}));

module.exports = router;
