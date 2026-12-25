/**
 * WorkSphere API tests (Jest + Supertest).
 *
 * Run:  npm test
 *  - by default a throw-away in-memory MongoDB is started (mongodb-memory-server downloads it on first run)
 *  - or point at any EMPTY test database:  MONGO_TEST_URI="mongodb+srv://.../worksphere_test" npm test
 *    (the database name must contain "test" because the tests wipe it)
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.TZ = 'Asia/Kolkata';
const request = require('supertest');
const mongoose = require('mongoose');
const M = require('../src/models');
const { createApp } = require('../src/app');
const { seedDemo } = require('../src/seed');

let mongod, app;
const PASSWORD = 'Demo@12345';
const as = (token) => ({ Authorization: `Bearer ${token}` });
async function demo(company, role) {
  const r = await request(app).post('/api/auth/demo-login').send({ company, role });
  expect(r.status).toBe(200);
  return { token: r.body.token, user: r.body.user, company: r.body.company, h: as(r.body.token) };
}
const nextWeekday = (daysAhead) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); return d.toLocaleDateString('sv-SE'); };

beforeAll(async () => {
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
  if (!/test/i.test(mongoose.connection.name) && !mongod) throw new Error('Refusing to wipe a database whose name does not contain "test"');
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(M).map((m) => m.init()));
  await seedDemo();
  app = createApp();
});
afterAll(async () => { await mongoose.disconnect(); if (mongod) await mongod.stop(); });

describe('Demo data seeding', () => {
  test('creates 3 demo companies with 60-80 employees and 150-200 tasks', async () => {
    expect(await M.Company.countDocuments({ isDemo: true })).toBe(3);
    const people = await M.User.countDocuments({ role: { $ne: 'superadmin' } });
    expect(people).toBeGreaterThanOrEqual(60);
    expect(people).toBeLessThanOrEqual(80);
    const tasks = await M.Task.countDocuments();
    expect(tasks).toBeGreaterThanOrEqual(150);
    expect(tasks).toBeLessThanOrEqual(200);
  });
  test('every tenant record carries companyId and demo flag; passwords are bcrypt hashes', async () => {
    expect(await M.Task.countDocuments({ companyId: null })).toBe(0);
    expect(await M.Project.countDocuments({ isDemo: { $ne: true } })).toBe(0);
    const u = await M.User.findOne({ email: 'admin@technova.demo' }).select('+password').lean();
    expect(u.password).toMatch(/^\$2[aby]\$/);
  });
  test('running the seed again does not duplicate anything', async () => {
    const before = await M.User.countDocuments();
    const r = await seedDemo();
    expect(r.seeded).toBe(false);
    expect(await M.User.countDocuments()).toBe(before);
  });
});

describe('Authentication', () => {
  test('manual login with the documented demo credentials works', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'manager@pixelcraft.demo', password: PASSWORD });
    expect(r.status).toBe(200);
    expect(r.body.user.role).toBe('manager');
    expect(r.body.user.password).toBeUndefined();
  });
  test('wrong password is rejected', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'admin@technova.demo', password: 'nope' });
    expect(r.status).toBe(401);
  });
  test('protected routes need a valid token', async () => {
    expect((await request(app).get('/api/projects')).status).toBe(401);
    expect((await request(app).get('/api/projects').set('Authorization', 'Bearer garbage')).status).toBe(401);
  });
  test('demo selector lists the three companies', async () => {
    const r = await request(app).get('/api/demo/companies');
    expect(r.status).toBe(200);
    expect(r.body.companies.map((c) => c.slug).sort()).toEqual(['codebridge', 'pixelcraft', 'technova']);
    expect(r.body.password).toBe(PASSWORD);
  });
  test('registration validates input and creates an isolated workspace', async () => {
    expect((await request(app).post('/api/auth/register').send({ companyName: 'A', name: 'B', email: 'bad', password: 'Abcdef12' })).status).toBe(400);
    expect((await request(app).post('/api/auth/register').send({ companyName: 'A', name: 'B', email: 'b@acme.test', password: 'short' })).status).toBe(400);
    const r = await request(app).post('/api/auth/register').send({ companyName: 'Acme Test Co', name: 'Ada Owner', email: 'ada@acme.test', password: 'Acme12345' });
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe('admin');
    expect((await request(app).post('/api/auth/register').send({ companyName: 'Acme 2', name: 'Dup', email: 'ada@acme.test', password: 'Acme12345' })).status).toBe(409);
    const h = as(r.body.token);
    const users = await request(app).get('/api/users?limit=100').set(h);
    expect(users.body.total).toBe(1); // only herself - none of the demo companies' people
    const dash = await request(app).get('/api/dashboard').set(h);
    expect(dash.body.stats.employees).toBe(1);
    expect(dash.body.stats.completedProjects).toBe(0);
  });
  test('forgot / reset password flow', async () => {
    await request(app).post('/api/auth/register').send({ companyName: 'Reset Co', name: 'Rita', email: 'rita@reset.test', password: 'Reset12345' });
    const f = await request(app).post('/api/auth/forgot-password').send({ email: 'rita@reset.test' });
    expect(f.status).toBe(200);
    expect(f.body.devResetToken).toBeTruthy();
    expect((await request(app).post('/api/auth/reset-password').send({ token: 'wrong', password: 'NewPass123' })).status).toBe(400);
    expect((await request(app).post('/api/auth/reset-password').send({ token: f.body.devResetToken, password: 'NewPass123' })).status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ email: 'rita@reset.test', password: 'NewPass123' })).status).toBe(200);
  });
});

describe('Multi-tenant isolation (the most important part)', () => {
  let tn, pc, pcProject, pcUser;
  beforeAll(async () => {
    tn = await demo('technova', 'admin');
    pc = await demo('pixelcraft', 'admin');
    pcProject = (await request(app).get('/api/projects?limit=1').set(pc.h)).body.data[0];
    pcUser = (await request(app).get('/api/users?limit=5').set(pc.h)).body.data[0];
  });
  test('lists only ever contain the caller\'s own company', async () => {
    const tnId = String(tn.company._id), pcId = String(pc.company._id);
    for (const path of ['projects', 'tasks', 'users', 'departments', 'clients', 'meetings', 'announcements', 'documents', 'leaves', 'expenses', 'timesheets', 'activity', 'attendance']) {
      const r = await request(app).get(`/api/${path}?limit=500`).set(tn.h);
      expect(r.status).toBe(200);
      expect(r.body.data.length).toBeGreaterThan(0);
      expect(JSON.stringify(r.body)).not.toContain(pcId);
      expect(JSON.stringify(r.body)).not.toContain('@pixelcraft.demo');
    }
    expect(tnId).not.toBe(pcId);
  });
  test('another company\'s record cannot be read, edited or deleted by id', async () => {
    expect((await request(app).get(`/api/projects/${pcProject._id}`).set(tn.h)).status).toBe(404);
    expect((await request(app).put(`/api/projects/${pcProject._id}`).set(tn.h).send({ name: 'hacked' })).status).toBe(404);
    expect((await request(app).delete(`/api/projects/${pcProject._id}`).set(tn.h)).status).toBe(404);
    expect((await request(app).get(`/api/users/${pcUser._id}`).set(tn.h)).status).toBe(404);
    expect((await M.Project.findById(pcProject._id)).name).not.toBe('hacked');
  });
  test('cannot attach own records to another company\'s project or user', async () => {
    const own = (await request(app).get('/api/users?limit=5').set(tn.h)).body.data[0];
    const t1 = await request(app).post('/api/tasks').set(tn.h).send({ title: 'x', project: pcProject._id });
    expect(t1.status).toBe(400);
    const tnProject = (await request(app).get('/api/projects?limit=1').set(tn.h)).body.data[0];
    const t2 = await request(app).post('/api/tasks').set(tn.h).send({ title: 'x', project: tnProject._id, assignee: pcUser._id });
    expect(t2.status).toBe(400);
    const t3 = await request(app).post('/api/tasks').set(tn.h).send({ title: 'ok', project: tnProject._id, assignee: own._id });
    expect(t3.status).toBe(201);
  });
  test('a companyId sent in the body is ignored', async () => {
    const r = await request(app).post('/api/departments').set(tn.h).send({ name: 'Injected Dept', companyId: pc.company._id });
    expect(r.status).toBe(201);
    expect(String((await M.Department.findById(r.body._id)).companyId)).toBe(String(tn.company._id));
  });
  test('chat rooms of another company are not accessible', async () => {
    expect((await request(app).get(`/api/chat/messages?room=project:${pcProject._id}`).set(tn.h)).status).toBe(403);
    const dm = `dm:${[tn.user._id, pcUser._id].sort().join(':')}`;
    expect((await request(app).post('/api/chat/messages').set(tn.h).send({ room: dm, text: 'hi' })).status).toBe(403);
    expect((await request(app).post('/api/chat/messages').set(tn.h).send({ room: 'general', text: 'hello team' })).status).toBe(201);
    const pcGeneral = await request(app).get('/api/chat/messages?room=general').set(pc.h);
    expect(JSON.stringify(pcGeneral.body)).not.toContain('hello team');
  });
  test('uploaded files are private to their company', async () => {
    const up = await request(app).post('/api/documents').set(pc.h).field('title', 'Secret plan').field('category', 'Shared').attach('file', Buffer.from('top secret content'), 'plan.txt');
    expect(up.status).toBe(201);
    const own = await request(app).get(`/api/documents/${up.body._id}/download`).set(pc.h);
    expect(own.status).toBe(200);
    expect(own.text || own.body.toString()).toContain('top secret content');
    expect((await request(app).get(`/api/documents/${up.body._id}/download`).set(tn.h)).status).toBe(404);
    expect((await request(app).get(`/api/documents/${up.body._id}`).set(tn.h)).status).toBe(404);
    const bad = await request(app).post('/api/documents').set(pc.h).field('title', 'evil').attach('file', Buffer.from('MZ'), 'virus.exe');
    expect(bad.status).toBe(400);
  });
  test('global search never leaks another company\'s data', async () => {
    const r = await request(app).get(`/api/search?q=${encodeURIComponent(pcUser.name.split(' ')[0])}`).set(tn.h);
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toContain('@pixelcraft.demo');
  });
});

describe('Role based access control', () => {
  let admin, manager, employee;
  beforeAll(async () => { admin = await demo('codebridge', 'admin'); manager = await demo('codebridge', 'manager'); employee = await demo('codebridge', 'employee'); });
  test('employees cannot create projects, departments, employees or announcements', async () => {
    expect((await request(app).post('/api/projects').set(employee.h).send({ name: 'P' })).status).toBe(403);
    expect((await request(app).post('/api/departments').set(employee.h).send({ name: 'D' })).status).toBe(403);
    expect((await request(app).post('/api/users').set(employee.h).send({ name: 'N', email: 'n@x.test' })).status).toBe(403);
    expect((await request(app).post('/api/announcements').set(employee.h).send({ title: 'T', body: 'B' })).status).toBe(403);
    expect((await request(app).get('/api/analytics').set(employee.h)).status).toBe(403);
    expect((await request(app).get('/api/export/employees').set(manager.h)).status).toBe(403);
  });
  test('only admins can add employees; the new employee can log in', async () => {
    expect((await request(app).post('/api/users').set(manager.h).send({ name: 'N', email: 'n@x.test' })).status).toBe(403);
    const r = await request(app).post('/api/users').set(admin.h).send({ name: 'Nina New', email: 'nina@codebridge.demo', designation: 'Tester', role: 'employee', password: 'Nina12345' });
    expect(r.status).toBe(201);
    expect(r.body.empId).toMatch(/^EMP\d{3}$/);
    expect(r.body.password).toBeUndefined();
    expect((await request(app).post('/api/auth/login').send({ email: 'nina@codebridge.demo', password: 'Nina12345' })).status).toBe(200);
    expect((await request(app).post('/api/users').set(admin.h).send({ name: 'Dup', email: 'nina@codebridge.demo', designation: 'x' })).status).toBe(409);
    // deactivated users are locked out immediately, even with a valid token
    const ninaToken = (await request(app).post('/api/auth/login').send({ email: 'nina@codebridge.demo', password: 'Nina12345' })).body.token;
    expect((await request(app).put(`/api/users/${r.body._id}`).set(admin.h).send({ status: 'inactive' })).status).toBe(200);
    expect((await request(app).get('/api/dashboard').set(as(ninaToken))).status).toBe(401);
  });
  test('an admin cannot deactivate or demote themselves', async () => {
    expect((await request(app).put(`/api/users/${admin.user._id}`).set(admin.h).send({ status: 'inactive' })).status).toBe(400);
    expect((await request(app).put(`/api/users/${admin.user._id}`).set(admin.h).send({ role: 'employee' })).status).toBe(400);
  });
  test('task lifecycle: employee -> review -> manager approves; employees cannot complete', async () => {
    const projects = (await request(app).get('/api/projects?limit=100').set(manager.h)).body.data;
    const project = projects.find((p) => p.members.some((m) => m._id === employee.user._id)) || projects[0];
    const created = await request(app).post('/api/tasks').set(manager.h).send({ title: 'Lifecycle task', project: project._id, assignee: employee.user._id, priority: 'High', dueDate: nextWeekday(5), estimatedHours: 6 });
    expect(created.status).toBe(201);
    const id = created.body._id;
    const unread = await request(app).get('/api/notifications?limit=5').set(employee.h);
    expect(unread.body.unread).toBeGreaterThan(0);
    expect((await request(app).put(`/api/tasks/${id}`).set(employee.h).send({ status: 'in_progress', actualHours: 2 })).status).toBe(200);
    expect((await request(app).put(`/api/tasks/${id}`).set(employee.h).send({ status: 'completed' })).status).toBe(403);
    expect((await request(app).put(`/api/tasks/${id}`).set(employee.h).send({ title: 'renamed', priority: 'Low', status: 'review' })).body.title).toBe('Lifecycle task'); // whitelist: title ignored
    const done = await request(app).put(`/api/tasks/${id}`).set(manager.h).send({ status: 'completed' });
    expect(done.status).toBe(200);
    expect(done.body.completedAt).toBeTruthy();
    expect((await request(app).put(`/api/tasks/${id}`).set(employee.h).send({ status: 'todo' })).status).toBe(403); // finished tasks are locked for employees
    const prog = (await request(app).get(`/api/projects/${project._id}`).set(manager.h)).body;
    expect(prog.progress).toBe(Math.round((prog.doneCount / prog.taskCount) * 100));
  });
  test('an employee cannot touch someone else\'s task', async () => {
    const all = (await request(app).get('/api/tasks?limit=500').set(admin.h)).body.data;
    const other = all.find((t) => t.assignee && t.assignee._id !== employee.user._id && t.status !== 'completed');
    expect((await request(app).put(`/api/tasks/${other._id}`).set(employee.h).send({ status: 'review' })).status).toBe(403);
  });
  test('a manager can only see and edit projects they manage or belong to', async () => {
    const mine = (await request(app).get('/api/projects?limit=100').set(manager.h)).body.data;
    const everything = (await request(app).get('/api/projects?limit=100').set(admin.h)).body.data;
    expect(mine.length).toBeLessThan(everything.length);
    const foreign = everything.find((p) => !mine.some((m) => m._id === p._id));
    expect((await request(app).put(`/api/projects/${foreign._id}`).set(manager.h).send({ name: 'nope' })).status).toBe(404);
  });
});

describe('Leave, attendance and approvals', () => {
  let manager, employee;
  beforeAll(async () => { manager = await demo('technova', 'manager'); employee = await demo('technova', 'employee'); });
  test('leave: balance check, overlap check, approval and balance update', async () => {
    const before = (await request(app).get('/api/leaves/balance').set(employee.h)).body;
    expect(before.Casual.total).toBe(12);
    const from = nextWeekday(40);
    const a = await request(app).post('/api/leaves').set(employee.h).send({ type: 'Casual', from, to: from, reason: 'Family event' });
    expect(a.status).toBe(201);
    expect(a.body.days).toBe(1);
    expect((await request(app).post('/api/leaves').set(employee.h).send({ type: 'Casual', from, to: from, reason: 'again' })).status).toBe(400);
    expect((await request(app).post('/api/leaves').set(employee.h).send({ type: 'Casual', from: nextWeekday(60), to: nextWeekday(120), reason: 'too long' })).status).toBe(400);
    expect((await request(app).put(`/api/leaves/${a.body._id}/review`).set(employee.h).send({ status: 'Approved' })).status).toBe(403);
    const ok = await request(app).put(`/api/leaves/${a.body._id}/review`).set(manager.h).send({ status: 'Approved', note: 'Enjoy' });
    expect(ok.status).toBe(200);
    expect((await request(app).put(`/api/leaves/${a.body._id}/review`).set(manager.h).send({ status: 'Rejected' })).status).toBe(400); // already decided
    const after = (await request(app).get('/api/leaves/balance').set(employee.h)).body;
    expect(after.Casual.remaining).toBe(before.Casual.remaining - 1);
  });
  test('attendance: check-in, double check-in blocked, check-out', async () => {
    const day = new Date().getDay();
    const inn = await request(app).post('/api/attendance/check-in').set(employee.h);
    expect(inn.status).toBe(201);
    expect(['Present', 'Late']).toContain(inn.body.status);
    expect((await request(app).post('/api/attendance/check-in').set(employee.h)).status).toBe(400);
    const out = await request(app).post('/api/attendance/check-out').set(employee.h);
    expect(out.status).toBe(200);
    expect(out.body.workHours).toBeGreaterThanOrEqual(0);
    expect((await request(app).post('/api/attendance/check-out').set(employee.h)).status).toBe(400);
    expect(day).toBeGreaterThanOrEqual(0);
  });
  test('expenses and timesheets follow the same approval rules', async () => {
    const e = await request(app).post('/api/expenses').set(employee.h).send({ title: 'Cab fare', category: 'Travel', amount: 450 });
    expect(e.status).toBe(201);
    expect((await request(app).post('/api/expenses').set(employee.h).send({ title: 'bad', amount: -5 })).status).toBe(400);
    expect((await request(app).put(`/api/expenses/${e.body._id}/review`).set(employee.h).send({ status: 'Approved' })).status).toBe(403);
    expect((await request(app).put(`/api/expenses/${e.body._id}/review`).set(manager.h).send({ status: 'Approved' })).status).toBe(200);
    expect((await request(app).put(`/api/expenses/${e.body._id}`).set(employee.h).send({ amount: 1 })).status).toBe(403); // approved = locked
  });
});

describe('Dashboard numbers come from the database', () => {
  test('admin dashboard equals real record counts', async () => {
    const admin = await demo('technova', 'admin');
    const cid = new mongoose.Types.ObjectId(admin.company._id);
    const d = (await request(app).get('/api/dashboard').set(admin.h)).body;
    expect(d.stats.employees).toBe(await M.User.countDocuments({ companyId: cid, status: 'active' }));
    expect(d.stats.completedProjects).toBe(await M.Project.countDocuments({ companyId: cid, status: 'Completed' }));
    expect(d.stats.pendingTasks).toBe(await M.Task.countDocuments({ companyId: cid, status: { $ne: 'completed' } }));
    expect(d.stats.overdueTasks).toBe(await M.Task.countDocuments({ companyId: cid, status: { $ne: 'completed' }, dueDate: { $lt: new Date() } }));
    expect(d.stats.pendingLeaves).toBe(await M.Leave.countDocuments({ companyId: cid, status: 'Pending' }));
  });
  test('analytics, performance, search and CSV export respond', async () => {
    const admin = await demo('pixelcraft', 'admin');
    expect((await request(app).get('/api/analytics').set(admin.h)).status).toBe(200);
    const perf = await request(app).get('/api/analytics/performance').set(admin.h);
    expect(perf.status).toBe(200);
    expect(perf.body.rows.length).toBeGreaterThan(5);
    expect((await request(app).get('/api/search?q=campaign').set(admin.h)).status).toBe(200);
    const csv = await request(app).get('/api/export/projects').set(admin.h);
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toContain('text/csv');
  });
  test('every role gets a working dashboard', async () => {
    for (const role of ['admin', 'manager', 'employee']) {
      const u = await demo('codebridge', role);
      const r = await request(app).get('/api/dashboard').set(u.h);
      expect(r.status).toBe(200);
      expect(r.body.role).toBe(role);
    }
  });
});

describe('Super admin', () => {
  test('manages companies but cannot use tenant APIs; others cannot use super APIs', async () => {
    const sa = await demo(null, 'superadmin');
    const stats = await request(app).get('/api/super/stats').set(sa.h);
    expect(stats.status).toBe(200);
    expect(stats.body.companies).toBeGreaterThanOrEqual(3);
    expect((await request(app).get('/api/projects').set(sa.h)).status).toBe(403);
    const emp = await demo('technova', 'employee');
    expect((await request(app).get('/api/super/stats').set(emp.h)).status).toBe(403);
    const adm = await demo('technova', 'admin');
    expect((await request(app).get('/api/super/companies').set(adm.h)).status).toBe(403);
  });
  test('a suspended company is locked out until re-activated', async () => {
    const sa = await demo(null, 'superadmin');
    const reg = await request(app).post('/api/auth/register').send({ companyName: 'Suspend Me Ltd', name: 'Sam', email: 'sam@suspend.test', password: 'Suspend123' });
    const h = as(reg.body.token);
    expect((await request(app).get('/api/projects').set(h)).status).toBe(200);
    expect((await request(app).put(`/api/super/companies/${reg.body.company._id}`).set(sa.h).send({ status: 'suspended' })).status).toBe(200);
    expect((await request(app).get('/api/projects').set(h)).status).toBe(403);
    expect((await request(app).post('/api/auth/login').send({ email: 'sam@suspend.test', password: 'Suspend123' })).status).toBe(403);
    await request(app).put(`/api/super/companies/${reg.body.company._id}`).set(sa.h).send({ status: 'active' });
    expect((await request(app).get('/api/projects').set(h)).status).toBe(200);
    expect((await request(app).delete(`/api/super/companies/${reg.body.company._id}`).set(sa.h)).status).toBe(200);
    expect(await M.User.countDocuments({ email: 'sam@suspend.test' })).toBe(0);
  });
});

describe('Demo reset', () => {
  test('restores demo data, keeps real companies, and old demo sessions stop working', async () => {
    const admin = await demo('technova', 'admin');
    await request(app).post('/api/departments').set(admin.h).send({ name: 'Temp visitor dept' });
    const real = await M.Company.countDocuments({ isDemo: false });
    expect(real).toBeGreaterThan(0);
    const r = await request(app).post('/api/demo/reset').set(admin.h);
    expect(r.status).toBe(200);
    expect(await M.Company.countDocuments({ isDemo: true })).toBe(3);
    expect(await M.Department.countDocuments({ name: 'Temp visitor dept' })).toBe(0);
    expect(await M.Company.countDocuments({ isDemo: false })).toBe(real);
    expect((await request(app).get('/api/dashboard').set(admin.h)).status).toBe(401);
    expect((await demo('technova', 'admin')).user.role).toBe('admin');
    // only demo admins may reset
    const reg = await request(app).post('/api/auth/register').send({ companyName: 'Real Co', name: 'Rob', email: 'rob@real.test', password: 'Realco123' });
    expect((await request(app).post('/api/demo/reset').set(as(reg.body.token))).status).toBe(403);
  });
});

describe('Dashboard detail lists and project info', () => {
  test('employee list shows department + phone, only own company, admin/manager only', async () => {
    const admin = await demo('technova', 'admin');
    const r = await request(app).get('/api/dashboard/details/employees').set(admin.h);
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(await M.User.countDocuments({ companyId: admin.company._id, status: 'active' }));
    expect(r.body.rows.every((u) => u.phone && u.department?.name)).toBe(true);
    const emp = await demo('technova', 'employee');
    expect((await request(app).get('/api/dashboard/details/employees').set(emp.h)).status).toBe(403);
    expect((await request(app).get('/api/dashboard/details/nope').set(admin.h)).status).toBe(404);
  });
  test('active projects carry topic, technologies and work scope, matching the dashboard number', async () => {
    const admin = await demo('codebridge', 'admin');
    const dash = await request(app).get('/api/dashboard').set(admin.h);
    const r = await request(app).get('/api/dashboard/details/projects?filter=active').set(admin.h);
    expect(r.body.total).toBe(dash.body.stats.activeProjects);
    expect(r.body.rows.every((p) => p.topic && p.technologies.length && p.workScope.length)).toBe(true);
  });
  test('project form accepts comma separated technologies', async () => {
    const admin = await demo('technova', 'admin');
    const r = await request(app).post('/api/projects').set(admin.h).send({ name: 'Tech test', technologies: 'React, Node.js, React', workScope: 'Login\nDashboard', topic: 'Testing' });
    expect(r.status).toBe(201);
    expect(r.body.technologies).toEqual(['React', 'Node.js']);
    expect(r.body.workScope).toEqual(['Login', 'Dashboard']);
  });
  test('manager only sees own team / own projects in the lists', async () => {
    const mgr = await demo('technova', 'manager');
    const all = await M.User.countDocuments({ companyId: mgr.company._id, status: 'active' });
    const r = await request(app).get('/api/dashboard/details/employees').set(mgr.h);
    expect(r.status).toBe(200);
    expect(r.body.total).toBeLessThan(all);
  });
});

describe('Company discovery platform (public) and onboarding', () => {
  test('public directory needs no login and lists demo companies + reference profiles', async () => {
    const r = await request(app).get('/api/public/companies?limit=48');
    expect(r.status).toBe(200);
    const names = r.body.data.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['TechNova Solutions', 'Infosys']));
    const st = (await request(app).get('/api/public/stats')).body;
    expect(st.companies).toBeGreaterThanOrEqual(3);
    expect(st.byIndustry.length).toBeGreaterThan(0);
  });
  test('public data never leaks private fields', async () => {
    const r = await request(app).get('/api/public/companies/technova');
    expect(r.status).toBe(200);
    const text = JSON.stringify(r.body);
    expect(text).not.toMatch(/password|settings|leavePolicy|"projects"|"_id"/);
    expect(r.body.employees).toBeGreaterThan(0);
  });
  test('smart search: "MERN Stack companies in Indore" finds TechNova only', async () => {
    const r = await request(app).get('/api/public/companies').query({ search: 'MERN Stack companies in Indore' });
    expect(r.body.data.map((c) => c.slug)).toEqual(['technova']);
  });
  test('filters: industry, work mode, technology, hiring, founded year', async () => {
    expect((await request(app).get('/api/public/companies').query({ workMode: 'Remote' })).body.data.every((c) => c.workMode === 'Remote')).toBe(true);
    expect((await request(app).get('/api/public/companies').query({ technology: 'Kafka' })).body.data.map((c) => c.slug)).toContain('codebridge');
    expect((await request(app).get('/api/public/companies').query({ hiring: 'true' })).body.data.every((c) => c.hiring)).toBe(true);
    const old = (await request(app).get('/api/public/companies').query({ foundedTo: 1950 })).body.data.map((c) => c.slug);
    expect(old).toContain('wipro');
    expect(old).not.toContain('technova');
    expect((await request(app).get('/api/public/companies').query({ size: '11-50', industry: 'IT Services' })).body.data.map((c) => c.slug)).toContain('technova');
  });
  test('regex characters in search are safe', async () => {
    expect((await request(app).get('/api/public/companies').query({ search: '(((' })).status).toBe(200);
  });
  test('unlisted or suspended companies disappear from the directory', async () => {
    const admin = await demo('pixelcraft', 'admin');
    await request(app).put('/api/company').set(admin.h).send({ isListed: false });
    expect((await request(app).get('/api/public/companies/pixelcraft')).status).toBe(404);
    await request(app).put('/api/company').set(admin.h).send({ isListed: true });
    expect((await request(app).get('/api/public/companies/pixelcraft')).status).toBe(200);
  });
  test('only company admin can edit the public profile and bad input is rejected', async () => {
    const emp = await demo('technova', 'employee');
    expect((await request(app).put('/api/company').set(emp.h).send({ tagline: 'x' })).status).toBe(403);
    const admin = await demo('technova', 'admin');
    expect((await request(app).put('/api/company').set(admin.h).send({ foundedYear: 1700 })).status).toBe(400);
    expect((await request(app).put('/api/company').set(admin.h).send({ careersUrl: 'javascript:alert(1)' })).status).toBe(400);
    const ok = await request(app).put('/api/company').set(admin.h).send({ technologies: 'MERN Stack, Java', leadership: 'Vikram Malhotra - CEO', milestones: '2014: Founded' });
    expect(ok.status).toBe(200);
    expect(ok.body.leadership[0].role).toBe('CEO');
  });
  test('reference profiles are not counted as workspaces by the super admin', async () => {
    const sa = await demo(null, 'superadmin');
    const stats = await request(app).get('/api/super/stats').set(sa.h);
    expect(stats.body.companies).toBe(await M.Company.countDocuments({ isReference: { $ne: true } }));
  });
  test('public announcements: only those flagged public, with company name', async () => {
    const r = await request(app).get('/api/public/announcements');
    expect(r.status).toBe(200);
    expect(r.body.length).toBeGreaterThan(0);
    expect(r.body[0].company.name).toBeTruthy();
    expect(JSON.stringify(r.body)).not.toMatch(/companyId/);
  });
  test('onboarding: admin starts / ticks items, employee can read own but not edit; tenant-safe', async () => {
    const admin = await demo('technova', 'admin');
    const emp = await demo('technova', 'employee');
    const add = await request(app).post('/api/users').set(admin.h).send({ name: 'New Joiner', email: 'new.joiner@technova.demo', designation: 'Developer' });
    expect(add.status).toBe(201);
    const id = add.body._id;
    const list = await request(app).get(`/api/users/${id}/onboarding`).set(admin.h);
    expect(list.body.total).toBeGreaterThan(0);
    expect(list.body.percent).toBe(0);
    const tick = await request(app).patch(`/api/users/${id}/onboarding/0`).set(admin.h).send({ done: true });
    expect(tick.body.done).toBe(1);
    expect((await request(app).patch(`/api/users/${id}/onboarding/0`).set(emp.h).send({ done: false })).status).toBe(403);
    expect((await request(app).get(`/api/users/${id}/onboarding`).set(emp.h)).status).toBe(403); // not their own
    const other = await demo('pixelcraft', 'admin');
    expect((await request(app).get(`/api/users/${id}/onboarding`).set(other.h)).status).toBe(404);
  });
  test('standard departments can be added once without duplicates', async () => {
    const admin = await demo('codebridge', 'admin');
    await request(app).post('/api/departments/defaults').set(admin.h);
    const again = await request(app).post('/api/departments/defaults').set(admin.h);
    expect(again.body.added).toEqual([]);
    const names = (await M.Department.find({ companyId: admin.company._id }).lean()).map((d) => d.name);
    expect(names).toEqual(expect.arrayContaining(['Development', 'Finance', 'Quality Assurance', 'UI/UX Design']));
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length);
  });
  test('dashboard shows in-progress tasks and leave detail list', async () => {
    const admin = await demo('technova', 'admin');
    const dash = await request(app).get('/api/dashboard').set(admin.h);
    const t = await request(app).get('/api/dashboard/details/tasks?filter=in_progress').set(admin.h);
    expect(t.body.total).toBe(dash.body.stats.inProgressTasks);
    const l = await request(app).get('/api/dashboard/details/approvals?filter=leave').set(admin.h);
    expect(l.body.total).toBe(dash.body.stats.pendingLeaves);
    expect(l.body.rows.every((r) => r.type === 'Leave')).toBe(true);
  });
});

describe('Reviews, verification, help desk, plans, task attachments', () => {
  test('reviews are public to read and show rating summary', async () => {
    const r = await request(app).get('/api/public/companies/technova/reviews');
    expect(r.status).toBe(200);
    expect(r.body.count).toBeGreaterThan(0);
    expect(r.body.data.every((x) => x.authorName && x.rating >= 1)).toBe(true);
    expect(JSON.stringify(r.body)).not.toMatch(/author"|email/);
    const list = await request(app).get('/api/public/companies?search=TechNova');
    expect(list.body.data[0].rating.count).toBeGreaterThan(0);
    expect(list.body.data[0].verified).toBe(true);
  });
  test('writing a review needs login, cannot target own company, validates input, one per user', async () => {
    expect((await request(app).put('/api/reviews/infosys').send({ rating: 5, title: 'Nice' })).status).toBe(401);
    const emp = await demo('technova', 'employee');
    expect((await request(app).put('/api/reviews/technova').set(emp.h).send({ rating: 5, title: 'My own' })).status).toBe(400);
    expect((await request(app).put('/api/reviews/infosys').set(emp.h).send({ rating: 9, title: 'Bad rating' })).status).toBe(400);
    const ok = await request(app).put('/api/reviews/infosys').set(emp.h).send({ rating: 4, title: 'Good public profile', text: 'Helpful info' });
    expect(ok.status).toBe(200);
    await request(app).put('/api/reviews/infosys').set(emp.h).send({ rating: 3, title: 'Edited review', text: '' });
    expect(await M.Review.countDocuments({ author: emp.user._id })).toBe(1);
    expect((await request(app).delete('/api/reviews/infosys').set(emp.h)).status).toBe(200);
  });
  test('super admin can verify a company and hide a review', async () => {
    const sa = await demo(null, 'superadmin');
    const co = await M.Company.findOne({ slug: 'pixelcraft' });
    const v = await request(app).put(`/api/super/companies/${co._id}`).set(sa.h).send({ verified: false });
    expect(v.body.verified).toBe(false);
    expect((await request(app).get('/api/public/companies').query({ verified: 'true', search: 'PixelCraft' })).body.data.length).toBe(0);
    await request(app).put(`/api/super/companies/${co._id}`).set(sa.h).send({ verified: true });
    const rev = await M.Review.findOne({ company: co._id });
    await request(app).put(`/api/super/reviews/${rev._id}`).set(sa.h).send({ hidden: true });
    const after = await request(app).get('/api/public/companies/pixelcraft/reviews');
    expect(after.body.data.find((r) => r.id === String(rev._id))).toBeUndefined();
    const emp = await demo('technova', 'employee');
    expect((await request(app).put(`/api/super/companies/${co._id}`).set(emp.h).send({ verified: true })).status).toBe(403);
  });
  test('help desk: employee sees only own tickets, admin triages, cross-company safe', async () => {
    const emp = await demo('technova', 'employee');
    const admin = await demo('technova', 'admin');
    const t = await request(app).post('/api/tickets').set(emp.h).send({ subject: 'Mouse not working', category: 'IT Support', priority: 'Low', description: 'Please replace' });
    expect(t.status).toBe(201);
    expect(t.body.status).toBe('Open');
    const mine = await request(app).get('/api/tickets').set(emp.h);
    expect(mine.body.data.every((x) => String(x.createdBy._id) === emp.user._id)).toBe(true);
    expect((await request(app).put(`/api/tickets/${t.body._id}`).set(emp.h).send({ status: 'Closed' })).body.status).not.toBe('Closed'); // employee cannot triage
    expect((await request(app).put(`/api/tickets/${t.body._id}`).set(admin.h).send({ status: 'Resolved' })).status).toBe(400); // needs a resolution
    const done = await request(app).put(`/api/tickets/${t.body._id}`).set(admin.h).send({ status: 'Resolved', resolution: 'Replaced the mouse' });
    expect(done.body.status).toBe('Resolved');
    const other = await demo('pixelcraft', 'admin');
    expect((await request(app).get(`/api/tickets/${t.body._id}`).set(other.h)).status).toBe(404);
  });
  test('plan limits are enforced and plan can be changed by admin only', async () => {
    const reg = await request(app).post('/api/auth/register').send({ companyName: 'Tiny Plan Co', name: 'Tina', email: 'tina@tiny.test', password: 'Tinyplan1' });
    const h = as(reg.body.token);
    expect((await request(app).get('/api/company/plan').set(h)).body.limit).toBe(10);
    for (let i = 0; i < 9; i++) expect((await request(app).post('/api/users').set(h).send({ name: `Emp ${i}`, email: `emp${i}@tiny.test` })).status).toBe(201);
    const blocked = await request(app).post('/api/users').set(h).send({ name: 'Eleven', email: 'eleven@tiny.test' });
    expect(blocked.status).toBe(402);
    expect((await request(app).post('/api/company/plan').set(h).send({ plan: 'Pro' })).body.limit).toBe(50);
    expect((await request(app).post('/api/users').set(h).send({ name: 'Eleven', email: 'eleven@tiny.test' })).status).toBe(201);
    expect((await request(app).post('/api/company/plan').set(h).send({ plan: 'Free' })).status).toBe(400); // too many employees to downgrade
    const emp = await demo('technova', 'employee');
    expect((await request(app).post('/api/company/plan').set(emp.h).send({ plan: 'Free' })).status).toBe(403);
  });
  test('task attachments: upload, list by task, download; other company cannot access', async () => {
    const emp = await demo('technova', 'employee');
    const task = await M.Task.findOne({ companyId: emp.company._id, assignee: emp.user._id });
    const up = await request(app).post('/api/documents').set(emp.h).field('title', 'Spec').field('task', String(task._id)).attach('file', Buffer.from('hello task'), 'spec.txt');
    expect(up.status).toBe(201);
    expect(String(up.body.task)).toBe(String(task._id));
    const list = await request(app).get(`/api/documents?task=${task._id}`).set(emp.h);
    expect(list.body.data.length).toBeGreaterThan(0);
    expect((await request(app).get(`/api/documents/${up.body._id}/download`).set(emp.h)).status).toBe(200);
    const other = await demo('pixelcraft', 'admin');
    expect((await request(app).get(`/api/documents/${up.body._id}/download`).set(other.h)).status).toBe(404);
    expect((await request(app).post('/api/documents').set(other.h).field('title', 'x').field('task', String(task._id)).attach('file', Buffer.from('x'), 'x.txt')).status).toBe(400);
  });
});


describe('Sign in with company + position', () => {
  test('lists workspaces for the company picker', async () => {
    const r = await request(app).get('/api/public/workspaces');
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(true);
    if (r.body.length) expect(r.body[0]).toHaveProperty('slug');
  });
  test('rejects a wrong company or wrong position only after a correct password', async () => {
    const reg = await request(app).post('/api/auth/register').send({ companyName: 'LoginCheck Co', name: 'Owner', email: 'owner@logincheck.test', password: 'Passw0rd1' });
    expect(reg.status).toBe(201);
    const slug = reg.body.company.slug;
    const ok = await request(app).post('/api/auth/login').send({ email: 'owner@logincheck.test', password: 'Passw0rd1', company: slug, role: 'admin' });
    expect(ok.status).toBe(200);
    const badRole = await request(app).post('/api/auth/login').send({ email: 'owner@logincheck.test', password: 'Passw0rd1', company: slug, role: 'employee' });
    expect(badRole.status).toBe(403);
    const badCo = await request(app).post('/api/auth/login').send({ email: 'owner@logincheck.test', password: 'Passw0rd1', company: 'technova', role: 'admin' });
    expect(badCo.status).toBe(403);
    const badPw = await request(app).post('/api/auth/login').send({ email: 'owner@logincheck.test', password: 'wrong', company: slug, role: 'employee' });
    expect(badPw.status).toBe(401);
  });
});
