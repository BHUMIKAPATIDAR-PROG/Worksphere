const { Ticket, User } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, USER_FIELDS } = require('../utils/helpers');
const { notify } = require('../utils/notify');
const { logActivity } = require('../utils/activity');

const isStaff = (req) => req.user.role === 'admin' || req.user.role === 'manager';
const mine = (req, d) => String(d.createdBy) === String(req.user._id);

// Help desk: employees raise tickets and follow them; admins / managers triage, assign and resolve.
module.exports = crud(Ticket, {
  label: 'Ticket',
  titleField: 'subject',
  searchFields: ['subject', 'description', 'code'],
  filterFields: ['status', 'priority', 'category', 'assignedTo', 'createdBy'],
  sort: '-createdAt',
  populate: [{ path: 'createdBy', select: USER_FIELDS }, { path: 'assignedTo', select: USER_FIELDS }],
  roles: { create: ALL, update: ALL, remove: ALL },
  allowed: ['subject', 'description', 'category', 'priority'],
  // staff may also triage; the creator may edit the wording only while the ticket is still Open
  allowedUpdate: (req, doc) => (isStaff(req) ? ['subject', 'description', 'category', 'priority', 'status', 'assignedTo', 'resolution'] : ['subject', 'description', 'category', 'priority']),
  refs: { assignedTo: User },
  scope: (req) => (req.user.role === 'admin' ? null : { $or: [{ createdBy: req.user._id }, { assignedTo: req.user._id }] }),
  defaults: (req) => ({ createdBy: req.user._id, status: 'Open' }),
  canModify: (req, d) => isStaff(req) || (mine(req, d) && d.status === 'Open'),
  canDelete: (req, d) => req.user.role === 'admin' || (mine(req, d) && d.status === 'Open'),
  async beforeCreate(req, data) {
    if (!data.subject || !String(data.subject).trim()) throw new ApiError(400, 'Subject is required');
    data.code = `HD-${String((await Ticket.countDocuments({ companyId: req.companyId })) + 1).padStart(3, '0')}`;
  },
  async afterCreate(req, doc) {
    const admins = await User.find({ companyId: req.companyId, role: 'admin', status: 'active' }).distinct('_id');
    await notify(req.companyId, admins, { title: `New help desk ticket ${doc.code}`, message: doc.subject, type: 'info', link: '/helpdesk' }, req.user._id, !!req.user.isDemo);
  },
  async beforeUpdate(req, data, doc) {
    if (data.assignedTo === '') data.assignedTo = null;
    if (data.status && !['Open', 'In Progress', 'Resolved', 'Closed'].includes(data.status)) throw new ApiError(400, 'Invalid status');
    if (data.status && data.status !== doc.status) {
      req._statusChanged = true;
      data.resolvedAt = ['Resolved', 'Closed'].includes(data.status) ? new Date() : undefined;
      if (data.status === 'Resolved' && !String(data.resolution ?? doc.resolution).trim()) throw new ApiError(400, 'Please add a resolution note before resolving the ticket');
    }
    if (data.assignedTo && req.user.role !== 'admin') throw new ApiError(403, 'Only an admin can assign tickets');
  },
  async afterUpdate(req, doc) {
    if (req._statusChanged && String(doc.createdBy) !== String(req.user._id)) {
      await notify(req.companyId, [doc.createdBy], { title: `Ticket ${doc.code} is now ${doc.status}`, message: doc.subject, type: 'info', link: '/helpdesk' }, req.user._id, !!req.user.isDemo);
    }
    await logActivity(req, 'update', 'Ticket', doc._id, `${req.user.name} updated ticket ${doc.code}`);
  },
});
