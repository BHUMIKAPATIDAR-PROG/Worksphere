const mongoose = require('mongoose');
const { Message, Project, User } = require('../models');
const { ApiError, USER_FIELDS } = require('./helpers');
const { getIO } = require('./io');
const { notify } = require('./notify');

const dmRoom = (a, b) => `dm:${[String(a), String(b)].sort().join(':')}`;

/** Can this user (plain object with _id, companyId, role) use this chat room? */
async function canAccessRoom(user, room) {
  if (typeof room !== 'string') return false;
  if (room === 'general') return true;
  if (room.startsWith('project:')) {
    const id = room.slice(8);
    if (!mongoose.isValidObjectId(id)) return false;
    const p = await Project.findOne({ _id: id, companyId: user.companyId }).select('manager members').lean();
    if (!p) return false;
    return user.role === 'admin' || String(p.manager) === String(user._id) || p.members.map(String).includes(String(user._id));
  }
  if (room.startsWith('dm:')) {
    const [, a, b] = room.split(':');
    if (![a, b].every((x) => mongoose.isValidObjectId(x)) || ![a, b].includes(String(user._id)) || a === b) return false;
    const other = a === String(user._id) ? b : a;
    return !!(await User.exists({ _id: other, companyId: user.companyId, status: 'active' }));
  }
  return false;
}

const roomChannel = (companyId, room) => `chat:${companyId}:${room}`;

async function sendMessage(user, room, text) {
  text = String(text || '').trim();
  if (!text) throw new ApiError(400, 'Message cannot be empty');
  if (text.length > 2000) throw new ApiError(400, 'Message is too long (max 2000 characters)');
  if (!(await canAccessRoom(user, room))) throw new ApiError(403, 'You do not have access to this chat');
  const msg = await Message.create({ companyId: user.companyId, room, sender: user._id, text, isDemo: !!user.isDemo });
  const out = { ...msg.toObject(), sender: { _id: user._id, name: user.name, empId: user.empId, avatarColor: user.avatarColor, designation: user.designation } };
  const io = getIO();
  if (io) io.to(roomChannel(user.companyId, room)).emit('chat:message', out);
  if (room.startsWith('dm:')) {
    const other = room.split(':').slice(1).find((x) => x !== String(user._id));
    await notify(user.companyId, [other], { title: `New message from ${user.name}`, message: text.slice(0, 80), type: 'chat', link: `/chat?room=${encodeURIComponent(room)}` }, user._id, !!user.isDemo);
  }
  return out;
}
module.exports = { canAccessRoom, sendMessage, dmRoom, roomChannel, USER_FIELDS };
