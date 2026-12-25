const { Meeting, User, Project } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, USER_FIELDS } = require('../utils/helpers');
const { notify } = require('../utils/notify');

const owns = (req, m) => req.user.role === 'admin' || String(m.organizer) === String(req.user._id);
const checkTimes = (start, end) => {
  if (!start || !end || isNaN(new Date(start)) || isNaN(new Date(end))) throw new ApiError(400, 'Valid start and end time are required');
  if (new Date(end) <= new Date(start)) throw new ApiError(400, 'End time must be after start time');
};

module.exports = crud(Meeting, {
  label: 'Meeting',
  titleField: 'title',
  searchFields: ['title', 'agenda', 'location'],
  filterFields: ['project', 'organizer'],
  dateField: 'start',
  sort: '-start',
  populate: [{ path: 'organizer', select: USER_FIELDS }, { path: 'participants', select: USER_FIELDS }, { path: 'project', select: 'name code' }],
  roles: { create: ALL, update: ALL, remove: ALL },
  allowed: ['title', 'agenda', 'participants', 'project', 'start', 'end', 'location'],
  refs: { participants: User, project: Project },
  scope: (req) => (req.user.role === 'admin' ? null : { $or: [{ organizer: req.user._id }, { participants: req.user._id }] }),
  extraFilters: async (req) => {
    const now = new Date();
    if (req.query.when === 'upcoming') return [{ end: { $gte: now } }];
    if (req.query.when === 'past') return [{ end: { $lt: now } }];
    return [];
  },
  defaults: (req) => ({ organizer: req.user._id }),
  canModify: owns,
  canDelete: owns,
  async beforeCreate(req, data) {
    if (!data.title) throw new ApiError(400, 'Meeting title is required');
    checkTimes(data.start, data.end);
  },
  async beforeUpdate(req, data, doc) { checkTimes(data.start || doc.start, data.end || doc.end); },
  async afterCreate(req, doc) {
    await notify(req.companyId, doc.participants, { title: 'Meeting invitation', message: `${req.user.name} invited you to "${doc.title}"`, type: 'meeting', link: '/meetings' }, req.user._id, !!req.user.isDemo);
  },
  async afterUpdate(req, doc) {
    await notify(req.companyId, doc.participants, { title: 'Meeting updated', message: `"${doc.title}" was updated by ${req.user.name}`, type: 'meeting', link: '/meetings' }, req.user._id, !!req.user.isDemo);
  },
});
