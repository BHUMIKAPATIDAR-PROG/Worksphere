const { Notification } = require('../models');
const { emitToUser } = require('./io');

/** Create in-app notifications (and push them live through Socket.IO). */
async function notify(companyId, userIds, { title, message = '', type = 'info', link = '' }, actorId = null, isDemo = false) {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))].filter((id) => String(actorId) !== id);
  if (!ids.length) return [];
  const docs = await Notification.insertMany(
    ids.map((user) => ({ companyId, user, title, message, type, link, isDemo }))
  );
  docs.forEach((d) => emitToUser(d.user, 'notification', d));
  return docs;
}
module.exports = { notify };
