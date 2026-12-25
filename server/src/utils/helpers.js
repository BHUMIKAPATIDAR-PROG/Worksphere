class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pick = (obj, keys) => {
  const out = {};
  keys.forEach((k) => {
    if (obj && obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
};
const pad = (n) => String(n).padStart(2, '0');
// Local-date key like 2026-12-16 (server TZ is set to Asia/Kolkata by default in server.js)
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const endOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const validPassword = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
const validEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const USER_FIELDS = 'name empId avatarColor designation email role';
const ONBOARDING_STEPS = ['Submit ID and joining documents', 'Receive laptop and company accounts', 'HR induction and policy walkthrough', 'Meet the team and reporting manager', 'Complete security and code-of-conduct training', 'Agree first-30-days goals'];
const newOnboarding = () => ONBOARDING_STEPS.map((title) => ({ title, done: false }));
const DEFAULT_DEPARTMENTS = [['Development', 'Software development'], ['Frontend', 'Web and UI engineering'], ['Backend', 'APIs, databases and services'], ['Quality Assurance', 'Testing and quality'], ['UI/UX Design', 'Product and visual design'], ['Human Resources', 'People, hiring and culture'], ['Marketing', 'Brand and growth'], ['Sales', 'Business development'], ['Finance', 'Accounts and budgeting']];
module.exports = {
  newOnboarding, ONBOARDING_STEPS, DEFAULT_DEPARTMENTS,
  ApiError, asyncHandler, escapeRegex, pick, dateKey, monthKey, startOfDay, endOfDay, addDays, validPassword, validEmail, USER_FIELDS,
};
