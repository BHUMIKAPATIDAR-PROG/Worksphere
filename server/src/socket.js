const { Server } = require('socket.io');
const { User } = require('./models');
const { verifyToken } = require('./middleware/auth');
const { setIO } = require('./utils/io');
const { canAccessRoom, sendMessage, roomChannel } = require('./utils/chat');

const online = new Map(); // companyId -> Map(userId -> connection count)

function initSocket(httpServer, corsOrigin) {
  const io = new Server(httpServer, { cors: { origin: corsOrigin, credentials: true } });
  setIO(io);

  // Authenticate every socket with the same JWT as the REST API
  io.use(async (socket, next) => {
    try {
      const payload = verifyToken(socket.handshake.auth?.token);
      const user = await User.findById(payload.id).lean();
      if (!user || user.status !== 'active' || !user.companyId) return next(new Error('unauthorized'));
      socket.user = user;
      next();
    } catch (e) { next(new Error('unauthorized')); }
  });

  io.on('connection', (socket) => {
    const u = socket.user, cid = String(u.companyId), uid = String(u._id);
    socket.join(`company:${cid}`); // company-wide events are scoped to this room ONLY
    socket.join(`user:${uid}`);
    if (!online.has(cid)) online.set(cid, new Map());
    const m = online.get(cid);
    m.set(uid, (m.get(uid) || 0) + 1);
    io.to(`company:${cid}`).emit('presence', [...m.keys()]);
    socket.emit('presence', [...m.keys()]);

    socket.on('chat:join', async (room, ack) => {
      const ok = await canAccessRoom(u, room);
      if (ok) socket.join(roomChannel(cid, room));
      if (typeof ack === 'function') ack({ ok });
    });
    socket.on('chat:leave', (room) => socket.leave(roomChannel(cid, room)));
    socket.on('chat:send', async ({ room, text } = {}, ack) => {
      try { await sendMessage(u, room, text); if (typeof ack === 'function') ack({ ok: true }); }
      catch (e) { if (typeof ack === 'function') ack({ ok: false, message: e.message }); }
    });
    socket.on('chat:typing', async ({ room } = {}) => {
      if (await canAccessRoom(u, room)) socket.to(roomChannel(cid, room)).emit('chat:typing', { room, user: { _id: uid, name: u.name } });
    });
    socket.on('disconnect', () => {
      const left = (m.get(uid) || 1) - 1;
      if (left <= 0) m.delete(uid); else m.set(uid, left);
      io.to(`company:${cid}`).emit('presence', [...m.keys()]);
    });
  });
  return io;
}
module.exports = { initSocket };
