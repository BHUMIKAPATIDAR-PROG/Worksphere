const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User, Company, Department, Announcement } = require('../models');
const { protect, signToken } = require('../middleware/auth');
const { ApiError, asyncHandler, validEmail, validPassword, pick, DEFAULT_DEPARTMENTS } = require('../utils/helpers');
const { logActivity } = require('../utils/activity');

const router = express.Router();
const COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777', '#0d9488'];
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);

const publicUser = (u) => ({
  _id: u._id, companyId: u.companyId, empId: u.empId, name: u.name, email: u.email, role: u.role,
  designation: u.designation, department: u.department, phone: u.phone, skills: u.skills,
  avatarColor: u.avatarColor, isDemo: u.isDemo, joiningDate: u.joiningDate,
});

async function session(user, req) {
  const company = user.companyId ? await Company.findById(user.companyId).lean() : null;
  user.lastLogin = new Date();
  await User.updateOne({ _id: user._id }, { lastLogin: user.lastLogin });
  if (company) {
    req.user = user; req.companyId = company._id;
    await logActivity(req, 'login', 'Auth', user._id, `${user.name} logged in`);
  }
  return { token: signToken(user), user: publicUser(user), company };
}

// POST /api/auth/register  -> creates a NEW company workspace + its first admin
router.post('/register', asyncHandler(async (req, res) => {
  const { companyName, industry, location, name, email, password } = req.body;
  if (!companyName || !name || !email || !password) throw new ApiError(400, 'Company name, your name, email and password are required');
  if (!validEmail(email)) throw new ApiError(400, 'Please enter a valid email address');
  if (!validPassword(password)) throw new ApiError(400, 'Password must be at least 8 characters and include a letter and a number');
  if (await User.exists({ email: email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');
  const company = await Company.create({
    name: companyName.trim(), slug: `${slugify(companyName) || 'company'}-${crypto.randomBytes(2).toString('hex')}`,
    industry: industry || 'IT Services', location: location || '', ceoName: name.trim(), brandColor: COLORS[Math.floor(Math.random() * COLORS.length)],
  });
  const admin = await User.create({
    companyId: company._id, empId: 'EMP001', name: name.trim(), email, password: await bcrypt.hash(password, 10), role: 'admin',
    designation: 'Company Admin', avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
  });
  await Department.insertMany(DEFAULT_DEPARTMENTS.map(([name, description]) => ({ companyId: company._id, name, description })));
  await Announcement.create({ companyId: company._id, title: `Welcome to ${company.name} on WorkSphere`, body: 'Start by adding departments, employees and your first project.', category: 'Notice', author: admin._id, pinned: true });
  res.status(201).json(await session(admin.toObject(), req));
}));

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) throw new ApiError(401, 'Invalid email or password');
  if (user.status !== 'active') throw new ApiError(403, 'Your account is deactivated. Contact your company admin');
  // Optional "sign in as": the login page sends the chosen company + position. Checked only AFTER the password is correct.
  const { company: slug, role } = req.body;
  if (slug) {
    const chosen = await Company.findOne({ slug: String(slug).toLowerCase() }).select('_id name');
    if (!chosen || String(user.companyId) !== String(chosen._id)) throw new ApiError(403, `This account does not belong to ${chosen ? chosen.name : 'that company'}. Choose the company you work for.`);
  }
  if (role && user.role !== role) {
    const names = { admin: 'Company Admin', manager: 'Project Manager', employee: 'Employee', superadmin: 'Platform Admin' };
    throw new ApiError(403, `This account is a ${names[user.role] || user.role}, not a ${names[role] || role}. Please choose your correct position.`);
  }
  if (user.companyId) {
    const c = await Company.findById(user.companyId).select('status');
    if (!c || c.status !== 'active') throw new ApiError(403, 'This company workspace is suspended');
  }
  res.json(await session(user.toObject(), req));
}));

// POST /api/auth/demo-login  { company: 'technova', role: 'admin|manager|employee' }  (works ONLY for seeded demo users)
router.post('/demo-login', asyncHandler(async (req, res) => {
  if (process.env.DEMO_MODE === 'false') throw new ApiError(403, 'Demo mode is disabled on this server');
  const { company: slug, role } = req.body;
  if (!['admin', 'manager', 'employee', 'superadmin'].includes(role)) throw new ApiError(400, 'Invalid role');
  let user;
  if (role === 'superadmin') user = await User.findOne({ role: 'superadmin', isDemo: true });
  else {
    const company = await Company.findOne({ slug, isDemo: true });
    if (!company) throw new ApiError(404, 'Demo company not found');
    user = await User.findOne({ companyId: company._id, role, isDemo: true, status: 'active' }).sort({ empId: 1 });
  }
  if (!user) throw new ApiError(404, 'Demo account not found. Run the seed script first');
  res.json(await session(user.toObject(), req));
}));

router.get('/me', protect, asyncHandler(async (req, res) => {
  const company = req.companyId ? await Company.findById(req.companyId).lean() : null;
  const user = await User.findById(req.user._id).populate('department', 'name').populate('reportingManager', 'name').lean();
  res.json({ user: { ...publicUser(user), department: user.department, reportingManager: user.reportingManager }, company });
}));

// Self-service profile (name, phone, skills only - role/email can never be changed here)
router.put('/profile', protect, asyncHandler(async (req, res) => {
  const data = pick(req.body, ['name', 'phone', 'skills']);
  if (data.name !== undefined && !String(data.name).trim()) throw new ApiError(400, 'Name cannot be empty');
  if (typeof data.skills === 'string') data.skills = data.skills.split(',').map((s) => s.trim()).filter(Boolean);
  const user = await User.findByIdAndUpdate(req.user._id, data, { new: true, runValidators: true }).lean();
  res.json(publicUser(user));
}));

router.put('/change-password', protect, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword || '', user.password))) throw new ApiError(400, 'Current password is incorrect');
  if (!validPassword(newPassword)) throw new ApiError(400, 'New password must be at least 8 characters with a letter and a number');
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: 'Password changed successfully' });
}));

router.post('/forgot-password', asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  const out = { message: 'If this email is registered, a reset link has been generated.' };
  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    user.resetToken = crypto.createHash('sha256').update(token).digest('hex');
    user.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    // No email server is configured: in development the token is returned so the flow can be tested end to end.
    // In production plug an email provider (e.g. Nodemailer) in here and DO NOT return the token.
    if (process.env.NODE_ENV !== 'production') out.devResetToken = token;
    else console.log(`[password-reset] token for ${user.email}: ${token}`);
  }
  res.json(out);
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!validPassword(password)) throw new ApiError(400, 'Password must be at least 8 characters with a letter and a number');
  const hash = crypto.createHash('sha256').update(String(token || '')).digest('hex');
  const user = await User.findOne({ resetToken: hash, resetExpires: { $gt: new Date() } }).select('+resetToken +resetExpires');
  if (!user) throw new ApiError(400, 'Reset link is invalid or expired');
  user.password = await bcrypt.hash(password, 10);
  user.resetToken = undefined; user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can log in now.' });
}));

module.exports = router;
