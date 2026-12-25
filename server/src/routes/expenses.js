const { Expense } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, USER_FIELDS } = require('../utils/helpers');
const { userScope } = require('../utils/scopes');
const { addReviewRoute } = require('../utils/review');

const router = require('express').Router();
addReviewRoute(router, Expense, { label: 'Expense', pending: 'Pending' });
router.use('/', crud(Expense, {
  label: 'Expense',
  titleField: 'title',
  searchFields: ['title', 'description'],
  filterFields: ['user', 'category', 'status'],
  dateField: 'date',
  sort: '-date',
  populate: [{ path: 'user', select: USER_FIELDS }, { path: 'reviewedBy', select: 'name' }],
  roles: { create: ALL, update: ALL, remove: ALL },
  allowed: ['title', 'category', 'amount', 'date', 'description'],
  scope: (req) => userScope(req, 'user'),
  defaults: (req) => ({ user: req.user._id, status: 'Pending' }),
  canModify: (req, d) => String(d.user) === String(req.user._id) && d.status === 'Pending',
  canDelete: (req, d) => (String(d.user) === String(req.user._id) && d.status === 'Pending') || req.user.role === 'admin',
  async beforeCreate(req, data) {
    if (!data.title) throw new ApiError(400, 'Title is required');
    if (!(Number(data.amount) > 0)) throw new ApiError(400, 'Amount must be greater than zero');
  },
  async beforeUpdate(req, data) {
    if (data.amount !== undefined && !(Number(data.amount) > 0)) throw new ApiError(400, 'Amount must be greater than zero');
  },
}));
module.exports = router;
