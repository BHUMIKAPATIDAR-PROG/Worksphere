const jwt = require('jsonwebtoken');
const { User, Company } = require('../models');
const { ApiError, asyncHandler } = require('../utils/helpers');

const JWT_SECRET = () => process.env.JWT_SECRET || 'dev-only-secret-change-me';
const signToken = (user) =>
  jwt.sign({ id: user._id, companyId: user.companyId || null, role: user.role }, JWT_SECRET(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
const verifyToken = (token) => jwt.verify(token, JWT_SECRET());

/** Authentication: who are you? Loads a fresh user from DB on every call so deactivation/role changes apply immediately. */
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please log in to continue');
  let payload;
  try {
    payload = verifyToken(token);
  } catch (e) {
    throw new ApiError(401, 'Session expired. Please log in again');
  }
  const user = await User.findById(payload.id).lean();
  if (!user || user.status !== 'active') throw new ApiError(401, 'Account not found or deactivated');
  if (user.companyId) {
    const company = await Company.findById(user.companyId).select('status').lean();
    if (!company || company.status !== 'active') throw new ApiError(403, 'This company workspace is suspended');
  }
  req.user = user;
  // Tenant id ALWAYS comes from the DB user, never from the request body/query/headers.
  req.companyId = user.companyId;
  next();
});

/** Authorization: are you allowed to do this? */
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission to perform this action'));
  next();
};

/** Routes that need a company workspace (everything except super admin). */
const requireTenant = (req, res, next) => {
  if (!req.companyId) return next(new ApiError(403, 'This area is only available inside a company workspace'));
  next();
};

module.exports = { protect, authorize, requireTenant, signToken, verifyToken };
