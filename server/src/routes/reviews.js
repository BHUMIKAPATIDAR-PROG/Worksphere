const express = require('express');
const { Company, User, Review } = require('../models');
const { asyncHandler, ApiError } = require('../utils/helpers');

// Authenticated review writing. Reading reviews is public (see routes/public.js).
// Rules: you cannot review your own company, one review per user per company, super admins do not review.
const router = express.Router();
const findCompany = async (slug) => {
  const c = await Company.findOne({ slug: String(slug).toLowerCase(), status: 'active', isListed: { $ne: false } }).select('name slug').lean();
  if (!c) throw new ApiError(404, 'Company not found');
  return c;
};

router.get('/:slug/mine', asyncHandler(async (req, res) => {
  const c = await findCompany(req.params.slug);
  const mine = await Review.findOne({ company: c._id, author: req.user._id }).lean();
  res.json({ review: mine || null, own: String(req.companyId) === String(c._id) });
}));

router.put('/:slug', asyncHandler(async (req, res) => {
  if (req.user.role === 'superadmin') throw new ApiError(403, 'Platform admins cannot write reviews');
  const c = await findCompany(req.params.slug);
  if (String(c._id) === String(req.companyId)) throw new ApiError(400, 'You cannot review your own company');
  const rating = Number(req.body.rating);
  const title = String(req.body.title || '').trim();
  const text = String(req.body.text || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be between 1 and 5');
  if (title.length < 3 || title.length > 120) throw new ApiError(400, 'Title must be 3 to 120 characters');
  if (text.length > 1500) throw new ApiError(400, 'Review text can be at most 1500 characters');
  const mine = await Company.findById(req.companyId).select('name').lean();
  const doc = await Review.findOneAndUpdate(
    { company: c._id, author: req.user._id },
    { $set: { rating, title, text, hidden: false, authorName: req.user.name.split(' ')[0], authorCompany: mine?.name || '', isDemo: !!req.user.isDemo } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json(doc);
}));

router.delete('/:slug', asyncHandler(async (req, res) => {
  const c = await findCompany(req.params.slug);
  const r = await Review.findOneAndDelete({ company: c._id, author: req.user._id });
  if (!r) throw new ApiError(404, 'You have not reviewed this company');
  res.json({ message: 'Review deleted' });
}));
module.exports = router;
