const { Feedback, User } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, USER_FIELDS, monthKey } = require('../utils/helpers');
const { userScope, teamUserIds } = require('../utils/scopes');
const { notify } = require('../utils/notify');

module.exports = crud(Feedback, {
  label: 'Feedback',
  titleField: 'comment',
  searchFields: ['comment'],
  filterFields: ['user', 'month'],
  populate: [{ path: 'user', select: USER_FIELDS }, { path: 'givenBy', select: USER_FIELDS }],
  roles: { list: ALL, read: ALL, create: ['admin', 'manager'], update: ['admin', 'manager'], remove: ['admin', 'manager'] },
  allowed: ['user', 'month', 'rating', 'comment'],
  allowedUpdate: ['rating', 'comment'],
  refs: { user: User },
  scope: (req) => userScope(req, 'user'),
  defaults: (req) => ({ givenBy: req.user._id }),
  canModify: (req, d) => req.user.role === 'admin' || String(d.givenBy) === String(req.user._id),
  canDelete: (req, d) => req.user.role === 'admin' || String(d.givenBy) === String(req.user._id),
  async beforeCreate(req, data) {
    if (!data.user) throw new ApiError(400, 'Choose an employee');
    if (String(data.user) === String(req.user._id)) throw new ApiError(400, 'You cannot review yourself');
    const team = await teamUserIds(req);
    if (team && !team.includes(String(data.user))) throw new ApiError(403, 'You can only give feedback to your team');
    data.month = /^\d{4}-\d{2}$/.test(data.month || '') ? data.month : monthKey();
    const r = Number(data.rating);
    if (!(r >= 1 && r <= 5)) throw new ApiError(400, 'Rating must be between 1 and 5');
  },
  async beforeUpdate(req, data) {
    if (data.rating !== undefined && !(Number(data.rating) >= 1 && Number(data.rating) <= 5)) throw new ApiError(400, 'Rating must be between 1 and 5');
  },
  async afterCreate(req, doc) {
    await notify(req.companyId, [doc.user], { title: 'New performance feedback', message: `${req.user.name} gave you ${doc.rating}/5 for ${doc.month}`, type: 'performance', link: '/performance' }, req.user._id, !!req.user.isDemo);
  },
});
