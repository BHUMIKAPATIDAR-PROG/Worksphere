const express = require('express');
const { Company, User, Announcement, Review } = require('../models');
const { asyncHandler, escapeRegex } = require('../utils/helpers');

// PUBLIC company directory. Only marketing-style company facts are exposed here.
// Projects, tasks, clients, employees, documents and every other internal record are NEVER returned.
const router = express.Router();
const FIELDS = 'name slug industry location description tagline foundedYear ceoName workCulture coreValues services technologies website brandColor isDemo isReference createdAt headquarters locations sizeRange workMode benefits leadership careersUrl socialLinks milestones hiring views verified verifiedAt';
const base = { status: 'active', isListed: { $ne: false } };
const SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001+'];
const sizeFor = (n) => (n <= 10 ? '1-10' : n <= 50 ? '11-50' : n <= 200 ? '51-200' : n <= 500 ? '201-500' : n <= 1000 ? '501-1000' : n <= 5000 ? '1001-5000' : '5001+');
const STOP = new Set(['in', 'at', 'of', 'the', 'and', 'for', 'companies', 'company', 'stack', 'based', 'near']);

async function headcounts(ids) {
  const rows = await User.aggregate([{ $match: { companyId: { $in: ids }, status: 'active' } }, { $group: { _id: '$companyId', n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
}
async function ratings(ids) {
  const rows = await Review.aggregate([{ $match: { company: { $in: ids }, hidden: false } }, { $group: { _id: '$company', avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [String(r._id), { avg: Math.round(r.avg * 10) / 10, count: r.count }]));
}
// shape one company for public view (derives real headcount / size for WorkSphere workspaces)
const shape = (c, counts, rates = {}) => {
  const { _id, createdAt, views, ...rest } = c;
  const employees = c.isReference ? null : counts[String(_id)] || 0;
  return { ...rest, employees, sizeRange: c.isReference ? c.sizeRange : sizeFor(employees), rating: rates[String(_id)] || { avg: 0, count: 0 }, onPlatformSince: createdAt, kind: c.isReference ? 'reference' : 'workspace' };
};

// "MERN Stack companies in Indore": every meaningful word must match some public field
function textFilter(search) {
  const words = search.toLowerCase().split(/[^a-z0-9+#.]+/).filter((w) => w && !STOP.has(w));
  const fields = ['name', 'industry', 'location', 'headquarters.city', 'headquarters.state', 'headquarters.country', 'locations', 'ceoName', 'services', 'technologies', 'description', 'tagline'];
  return words.map((w) => ({ $or: fields.map((f) => ({ [f]: new RegExp(escapeRegex(w), 'i') })) }));
}

async function buildQuery(qs) {
  const and = [base];
  const search = String(qs.search || '').trim().slice(0, 100);
  if (search) and.push(...textFilter(search));
  const rx = (v) => new RegExp(escapeRegex(String(v).slice(0, 60)), 'i');
  if (qs.industry) and.push({ industry: String(qs.industry) });
  if (qs.location) and.push({ $or: ['location', 'headquarters.city', 'headquarters.state', 'headquarters.country', 'locations'].map((f) => ({ [f]: rx(qs.location) })) });
  if (qs.workMode) and.push({ workMode: String(qs.workMode) });
  if (qs.technology) and.push({ technologies: rx(qs.technology) });
  if (qs.service) and.push({ services: rx(qs.service) });
  if (qs.hiring === 'true') and.push({ hiring: true });
  if (qs.verified === 'true') and.push({ verified: true });
  if (SIZES.includes(qs.size)) { // workspaces: size comes from real headcount; reference profiles: stored range
    const ws = await Company.find({ ...base, isReference: { $ne: true } }).select('_id').lean();
    const counts = await headcounts(ws.map((c) => c._id));
    const ids = ws.filter((c) => sizeFor(counts[String(c._id)] || 0) === qs.size).map((c) => c._id);
    and.push({ $or: [{ isReference: true, sizeRange: qs.size }, { _id: { $in: ids } }] });
  }
  const from = parseInt(qs.foundedFrom, 10), to = parseInt(qs.foundedTo, 10);
  if (from || to) and.push({ foundedYear: { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) } });
  return and;
}

router.get('/stats', asyncHandler(async (req, res) => {
  const [companies, referenceCompanies, all] = await Promise.all([
    Company.find({ ...base, isReference: { $ne: true } }).select('_id industry name slug brandColor createdAt views location').lean(),
    Company.countDocuments({ ...base, isReference: true }),
    Company.find(base).select('industry').lean(),
  ]);
  const ids = companies.map((c) => c._id);
  const employees = await User.countDocuments({ companyId: { $in: ids }, status: 'active' });
  const byIndustry = {};
  all.forEach((c) => { byIndustry[c.industry] = (byIndustry[c.industry] || 0) + 1; });
  const card = (c) => ({ name: c.name, slug: c.slug, brandColor: c.brandColor, industry: c.industry, location: c.location, joined: c.createdAt, views: c.views || 0 });
  res.json({
    companies: companies.length, // WorkSphere workspaces
    registered: await Company.countDocuments({ isReference: { $ne: true } }),
    active: companies.length,
    listed: all.length,
    referenceCompanies,
    employees,
    industries: Object.keys(byIndustry).sort(),
    byIndustry: Object.entries(byIndustry).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    recentlyJoined: [...companies].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5).map(card),
    trending: [...(await Company.find(base).select('name slug brandColor industry location createdAt views').sort('-views').limit(5).lean())].filter((c) => c.views > 0).map(card),
  });
}));

// Company picker on the sign-in page: names only (no counts, no profile). Companies hidden from the directory are not listed.
router.get('/workspaces', asyncHandler(async (req, res) => {
  const q = { ...base, isReference: { $ne: true } };
  const search = String(req.query.search || '').trim().slice(0, 60);
  if (search) q.name = new RegExp(escapeRegex(search), 'i');
  const rows = await Company.find(q).select('name slug industry location brandColor').sort('name').limit(20).lean();
  res.json(rows.map(({ _id, ...c }) => c));
}));

router.get('/announcements', asyncHandler(async (req, res) => {
  const live = await Company.find({ ...base, isReference: { $ne: true } }).select('name slug brandColor').lean();
  const map = Object.fromEntries(live.map((c) => [String(c._id), c]));
  const rows = await Announcement.find({ isPublic: true, companyId: { $in: live.map((c) => c._id) } }).sort('-createdAt').limit(8).select('title body category createdAt companyId').lean();
  res.json(rows.map((a) => ({ _id: a._id, title: a.title, body: a.body.slice(0, 220), category: a.category, createdAt: a.createdAt, company: { name: map[String(a.companyId)].name, slug: map[String(a.companyId)].slug, brandColor: map[String(a.companyId)].brandColor } })));
}));

router.get('/companies', asyncHandler(async (req, res) => {
  const q = { $and: await buildQuery(req.query) };
  const page = Math.max(1, parseInt(req.query.page, 10) || 1), limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const sort = req.query.sort === 'newest' ? '-createdAt' : req.query.sort === 'verified' ? '-verified isReference name' : req.query.sort === 'founded' ? 'foundedYear' : 'isReference name';
  const [rows, total] = await Promise.all([Company.find(q).select(FIELDS).sort(sort).skip((page - 1) * limit).limit(limit).lean(), Company.countDocuments(q)]);
  const counts = await headcounts(rows.map((c) => c._id));
  const rates = await ratings(rows.map((c) => c._id));
  res.json({ data: rows.map((c) => shape(c, counts, rates)), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

router.get('/companies/:slug', asyncHandler(async (req, res) => {
  const c = await Company.findOneAndUpdate({ ...base, slug: String(req.params.slug).toLowerCase() }, { $inc: { views: 1 } }, { new: true }).select(FIELDS).lean();
  if (!c) return res.status(404).json({ message: 'Company not found' });
  const counts = await headcounts([c._id]);
  const pubAnn = c.isReference ? [] : await Announcement.find({ companyId: c._id, isPublic: true }).sort('-createdAt').limit(3).select('title createdAt category').lean();
  const rates = await ratings([c._id]);
  res.json({ ...shape(c, counts, rates), announcements: pubAnn, sizes: SIZES });
}));

// Public reviews of a company (hidden ones are moderated away). Only first name + the author's company are exposed.
router.get('/companies/:slug/reviews', asyncHandler(async (req, res) => {
  const c = await Company.findOne({ ...base, slug: String(req.params.slug).toLowerCase() }).select('_id').lean();
  if (!c) return res.status(404).json({ message: 'Company not found' });
  const rows = await Review.find({ company: c._id, hidden: false }).sort('-createdAt').limit(30).select('rating title text authorName authorCompany createdAt isDemo').lean();
  const all = await Review.find({ company: c._id, hidden: false }).select('rating').lean();
  const breakdown = [5, 4, 3, 2, 1].map((n) => ({ stars: n, count: all.filter((r) => r.rating === n).length }));
  const avg = all.length ? Math.round((all.reduce((a, r) => a + r.rating, 0) / all.length) * 10) / 10 : 0;
  res.json({ avg, count: all.length, breakdown, data: rows.map(({ _id, ...r }) => ({ id: String(_id), ...r })) });
}));
module.exports = router;
