const { Timesheet, Project } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, USER_FIELDS } = require('../utils/helpers');
const { userScope } = require('../utils/scopes');
const { myProjectIds } = require('../utils/scopes');
const { addReviewRoute } = require('../utils/review');

const router = require('express').Router();
addReviewRoute(router, Timesheet, { label: 'Timesheet', pending: 'Submitted' });
router.use('/', crud(Timesheet, {
  label: 'Timesheet',
  titleField: 'description',
  searchFields: ['description'],
  filterFields: ['user', 'project', 'status'],
  dateField: 'date',
  sort: '-date',
  populate: [{ path: 'user', select: USER_FIELDS }, { path: 'project', select: 'name code' }],
  roles: { create: ALL, update: ALL, remove: ALL },
  allowed: ['project', 'date', 'hours', 'description'],
  refs: { project: Project },
  scope: (req) => userScope(req, 'user'),
  defaults: (req) => ({ user: req.user._id, status: 'Submitted' }),
  canModify: (req, d) => String(d.user) === String(req.user._id) && d.status === 'Submitted',
  canDelete: (req, d) => (String(d.user) === String(req.user._id) && d.status === 'Submitted') || req.user.role === 'admin',
  async beforeCreate(req, data) {
    if (!data.project || !data.date) throw new ApiError(400, 'Project and date are required');
    if (new Date(data.date) > new Date(Date.now() + 864e5)) throw new ApiError(400, 'You cannot log hours for a future date');
    if (req.user.role !== 'admin' && !(await myProjectIds(req)).map(String).includes(String(data.project))) throw new ApiError(403, 'You can only log hours on your own projects');
  },
}));
module.exports = router;
