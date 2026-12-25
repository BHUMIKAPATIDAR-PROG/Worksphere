const { ActivityLog } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { USER_FIELDS } = require('../utils/helpers');
const { userScope } = require('../utils/scopes');

// Read-only audit trail. admin: everything, manager: own team, employee: own actions.
module.exports = crud(ActivityLog, {
  label: 'Activity',
  titleField: 'message',
  searchFields: ['message', 'entity'],
  filterFields: ['action', 'entity', 'user'],
  populate: [{ path: 'user', select: USER_FIELDS }],
  roles: { list: ALL, read: ALL, create: [], update: [], remove: [] },
  scope: (req) => userScope(req, 'user'),
  log: false,
});
