const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { protect, authorize, requireTenant } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');

/** CLIENT_URL may hold several comma-separated origins (e.g. your Vercel domain + custom domain). Trailing slashes are ignored. */
const allowedOrigins = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: allowedOrigins(), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

  // Brute-force protection on login / register / password reset
  if (process.env.NODE_ENV !== 'test') {
    app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Please try again in a few minutes.' } }));
    app.use('/api/', rateLimit({ windowMs: 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests. Slow down a little.' } }));
  }

  // public / auth routes
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/demo', require('./routes/demo'));
  app.use('/api/public', require('./routes/public'));

  // platform operator (no tenant)
  app.use('/api/super', protect, authorize('superadmin'), require('./routes/super'));

  // every route below needs a logged-in user that belongs to a company workspace
  const tenant = [protect, requireTenant];
  app.use('/api/reviews', protect, require('./routes/reviews'));
  app.use('/api/company', tenant, require('./routes/company'));
  app.use('/api/dashboard', tenant, require('./routes/dashboard'));
  app.use('/api/analytics', tenant, require('./routes/analytics'));
  app.use('/api/search', tenant, require('./routes/search'));
  app.use('/api/export', tenant, require('./routes/export'));
  app.use('/api/chat', tenant, require('./routes/chat'));
  app.use('/api/notifications', tenant, require('./routes/notifications'));
  app.use('/api/users', tenant, require('./routes/users'));
  app.use('/api/departments', tenant, require('./routes/departments'));
  app.use('/api/tickets', tenant, require('./routes/tickets'));
  app.use('/api/clients', tenant, require('./routes/clients'));
  app.use('/api/projects', tenant, require('./routes/projects'));
  app.use('/api/tasks', tenant, require('./routes/tasks'));
  app.use('/api/attendance', tenant, require('./routes/attendance'));
  app.use('/api/leaves', tenant, require('./routes/leaves'));
  app.use('/api/meetings', tenant, require('./routes/meetings'));
  app.use('/api/announcements', tenant, require('./routes/announcements'));
  app.use('/api/documents', tenant, require('./routes/documents'));
  app.use('/api/goals', tenant, require('./routes/goals'));
  app.use('/api/feedback', tenant, require('./routes/feedback'));
  app.use('/api/timesheets', tenant, require('./routes/timesheets'));
  app.use('/api/expenses', tenant, require('./routes/expenses'));
  app.use('/api/activity', tenant, require('./routes/activity'));

  // production: serve the built React app from the same server (single deployment)
  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
module.exports = { createApp, allowedOrigins };
