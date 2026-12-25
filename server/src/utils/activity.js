const { ActivityLog } = require('../models');

/** Write an audit/activity record for a company. Never throws (logging must not break a request). */
async function logActivity(req, action, entity, entityId, message) {
  try {
    await ActivityLog.create({
      companyId: req.companyId || req.user.companyId,
      user: req.user._id,
      action,
      entity,
      entityId,
      message,
      isDemo: !!req.user.isDemo,
    });
  } catch (e) {
    console.error('activity log failed', e.message);
  }
}
module.exports = { logActivity };
