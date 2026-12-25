const { Announcement, User } = require('../models');
const { crud } = require('../utils/crud');
const { USER_FIELDS, ApiError } = require('../utils/helpers');
const { notify } = require('../utils/notify');

module.exports = crud(Announcement, {
  label: 'Announcement',
  titleField: 'title',
  searchFields: ['title', 'body'],
  filterFields: ['category', 'pinned'],
  sort: '-pinned -createdAt',
  populate: [{ path: 'author', select: USER_FIELDS }],
  roles: { create: ['admin', 'manager'], update: ['admin', 'manager'], remove: ['admin', 'manager'] },
  allowed: ['title', 'body', 'category', 'pinned', 'isPublic'],
  defaults: (req) => ({ author: req.user._id }),
  canModify: (req, d) => req.user.role === 'admin' || String(d.author) === String(req.user._id),
  canDelete: (req, d) => req.user.role === 'admin' || String(d.author) === String(req.user._id),
  async beforeCreate(req, data) { if (!data.title) throw new ApiError(400, 'Title is required'); },
  async afterCreate(req, doc) {
    const everyone = await User.find({ companyId: req.companyId, status: 'active' }).distinct('_id');
    await notify(req.companyId, everyone, { title: `📢 ${doc.title}`, message: doc.body.slice(0, 100), type: 'announcement', link: '/announcements' }, req.user._id, !!req.user.isDemo);
  },
});
