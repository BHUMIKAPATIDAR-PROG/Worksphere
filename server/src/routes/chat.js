const express = require('express');
const mongoose = require('mongoose');
const { Message, Project, User } = require('../models');
const { asyncHandler, ApiError, USER_FIELDS } = require('../utils/helpers');
const { canAccessRoom, sendMessage } = require('../utils/chat');

const router = express.Router();

router.get('/rooms', asyncHandler(async (req, res) => {
  const pf = { companyId: req.companyId };
  if (req.user.role !== 'admin') pf.$or = [{ manager: req.user._id }, { members: req.user._id }];
  const projects = await Project.find(pf).select('name code').sort('name').lean();
  const me = String(req.user._id);
  const dmRooms = await Message.distinct('room', { companyId: req.companyId, room: new RegExp(`^dm:.*${me}`) });
  const otherIds = dmRooms.map((r) => r.split(':').slice(1).find((x) => x !== me)).filter((x) => mongoose.isValidObjectId(x));
  const others = await User.find({ _id: { $in: otherIds }, companyId: req.companyId }).select(USER_FIELDS).lean();
  const oMap = Object.fromEntries(others.map((u) => [String(u._id), u]));
  res.json({
    general: { room: 'general', name: 'Company General' },
    projects: projects.map((p) => ({ room: `project:${p._id}`, name: p.name, code: p.code })),
    direct: dmRooms.map((r) => ({ room: r, user: oMap[r.split(':').slice(1).find((x) => x !== me)] })).filter((d) => d.user),
  });
}));

router.get('/messages', asyncHandler(async (req, res) => {
  const { room, before } = req.query;
  if (!(await canAccessRoom(req.user, room))) throw new ApiError(403, 'You do not have access to this chat');
  const filter = { companyId: req.companyId, room };
  if (before && !isNaN(new Date(before))) filter.createdAt = { $lt: new Date(before) };
  const msgs = await Message.find(filter).sort('-createdAt').limit(50).populate('sender', USER_FIELDS).lean();
  res.json(msgs.reverse());
}));

// REST fallback for sending (the UI uses Socket.IO; both go through the same checks)
router.post('/messages', asyncHandler(async (req, res) => {
  res.status(201).json(await sendMessage(req.user, req.body.room, req.body.text));
}));
module.exports = router;
