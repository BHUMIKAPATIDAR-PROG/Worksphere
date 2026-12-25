const express = require('express');
const { Notification } = require('../models');
const { asyncHandler, ApiError } = require('../utils/helpers');

const router = express.Router();
router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const filter = { companyId: req.companyId, user: req.user._id };
  if (req.query.unread === 'true') filter.read = false;
  const [data, total, unread] = await Promise.all([
    Notification.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ companyId: req.companyId, user: req.user._id, read: false }),
  ]);
  res.json({ data, total, unread, page, pages: Math.max(Math.ceil(total / limit), 1) });
}));
router.put('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ companyId: req.companyId, user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read' });
}));
router.put('/:id/read', asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, companyId: req.companyId, user: req.user._id }, { read: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json(n);
}));
router.delete('/', asyncHandler(async (req, res) => {
  const r = await Notification.deleteMany({ companyId: req.companyId, user: req.user._id, read: true });
  res.json({ message: `${r.deletedCount} cleared` });
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, companyId: req.companyId, user: req.user._id });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ message: 'Deleted' });
}));
module.exports = router;
