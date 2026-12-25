const { Goal, User } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, USER_FIELDS } = require('../utils/helpers');
const { userScope, teamUserIds } = require('../utils/scopes');

module.exports = crud(Goal, {
  label: 'Goal',
  titleField: 'title',
  searchFields: ['title', 'description'],
  filterFields: ['user', 'status'],
  dateField: 'dueDate',
  populate: [{ path: 'user', select: USER_FIELDS }],
  roles: { create: ALL, update: ALL, remove: ALL },
  allowed: ['title', 'description', 'progress', 'dueDate', 'status', 'user'],
  allowedUpdate: ['title', 'description', 'progress', 'dueDate', 'status'],
  refs: { user: User },
  scope: (req) => userScope(req, 'user'),
  canModify: async (req, doc) => String(doc.user) === String(req.user._id) || req.user.role === 'admin' || (req.user.role === 'manager' && (await teamUserIds(req)).includes(String(doc.user))),
  canDelete: async (req, doc) => String(doc.user) === String(req.user._id) || req.user.role === 'admin' || (req.user.role === 'manager' && (await teamUserIds(req)).includes(String(doc.user))),
  async beforeCreate(req, data) {
    if (!data.title) throw new ApiError(400, 'Goal title is required');
    if (req.user.role === 'employee' || !data.user) data.user = req.user._id;
    const team = await teamUserIds(req);
    if (team && !team.includes(String(data.user))) throw new ApiError(403, 'You can only set goals for your team');
    if (Number(data.progress) >= 100) data.status = 'Achieved';
  },
  async beforeUpdate(req, data) {
    if (data.progress !== undefined) {
      const p = Number(data.progress);
      if (isNaN(p) || p < 0 || p > 100) throw new ApiError(400, 'Progress must be between 0 and 100');
      if (p >= 100) data.status = 'Achieved';
      else if (p > 0 && !data.status) data.status = 'In Progress';
    }
  },
});
