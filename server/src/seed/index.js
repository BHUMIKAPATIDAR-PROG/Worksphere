const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const M = require('../models');
const D = require('./data');
const { saveBuffer, removeFile } = require('../utils/storage');
const { dateKey } = require('../utils/helpers');

const DEMO_PASSWORD = 'Demo@12345';
const oid = () => new mongoose.Types.ObjectId();

// deterministic random numbers so every environment gets the same demo data
function makeRng(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Directory-only public profiles of well-known companies (idempotent upsert, never touched by demo reset)
async function seedReference() {
  for (const c of D.REFERENCE_COMPANIES) {
    await M.Company.updateOne({ slug: c.slug }, { $set: { ...c, isReference: true, isDemo: false, status: 'active', isListed: true, plan: 'Free' } }, { upsert: true });
  }
}

async function seedDemo() {
  await seedReference();
  const slugs = D.COMPANIES.map((c) => c.slug);
  await ensureSuperAdmin();
  const existing = await M.Company.countDocuments({ slug: { $in: slugs }, isDemo: true });
  if (existing === slugs.length) return { seeded: false };
  if (existing > 0) await wipeDemo(false); // half-finished earlier run: start clean

  const rand = makeRng(20261216);
  const int = (a, b) => Math.floor(rand() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const chance = (p) => rand() < p;
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sample = (arr, n) => shuffle(arr).slice(0, n);
  const weighted = (pairs) => { let r = rand() * pairs.reduce((s, [, w]) => s + w, 0); for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
  const NOW = new Date();
  const at = (d, h = 10, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
  const daysAgo = (n, h = 10, m = 0) => { const d = new Date(NOW); d.setDate(d.getDate() - n); return at(d, h, m); };
  const daysAhead = (n, h = 10, m = 0) => daysAgo(-n, h, m);
  const weekdays = (from, to) => { let n = 0; for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) if (d.getDay() % 6 !== 0) n++; return n; };
  const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const bag = Object.fromEntries(Object.keys(M).map((k) => [k, []]));
  const counts = {};
  const companyIds = [];
  const reviewAuthors = [];

  try {
    for (const def of D.COMPANIES) {
      const companyId = oid();
      companyIds.push(companyId);
      const base = { companyId, isDemo: true };

      // ---------- departments ----------
      const deptId = Object.fromEntries(def.departments.map((n) => [n, oid()]));

      // ---------- people ----------
      const usedNames = new Set(def.team.flatMap((t) => t[4]));
      const uniqueName = () => { for (;;) { const n = `${pick(D.FIRST)} ${pick(D.LAST)}`; if (!usedNames.has(n)) { usedNames.add(n); return n; } } };
      const usedEmails = new Set();
      const people = [];
      let firstManager = true, firstEmployee = true;
      for (const [designation, dept, count, role, fixed] of def.team) {
        for (let i = 0; i < count; i++) {
          const name = fixed[i] || uniqueName();
          let email;
          if (role === 'admin') email = `admin@${def.domain}`;
          else if (role === 'manager' && firstManager) { email = `manager@${def.domain}`; firstManager = false; }
          else if (role === 'employee' && firstEmployee) { email = `employee@${def.domain}`; firstEmployee = false; }
          else email = `${name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, '.')}@${def.domain}`;
          while (usedEmails.has(email)) email = email.replace('@', `${int(2, 9)}@`);
          usedEmails.add(email);
          const skillPool = (D.SKILLS.find(([rx]) => rx.test(designation)) || [null, ['Communication', 'Teamwork']])[1];
          people.push({
            _id: oid(), ...base, empId: `EMP${String(people.length + 1).padStart(3, '0')}`, name, email, password: hash, role, designation, deptName: dept,
            department: deptId[dept], phone: `+91 98${int(10, 99)}0 ${int(10000, 99999)}`, skills: sample(skillPool, int(3, 4)),
            avatarColor: pick(D.COLORS), status: 'active', reportingManager: null,
            joiningDate: role === 'admin' ? daysAgo(int(1800, 2800)) : role === 'manager' ? daysAgo(int(900, 2000)) : daysAgo(int(60, 1500)),
          });
        }
      }
      const admin = people.find((p) => p.role === 'admin');
      const managers = people.filter((p) => p.role === 'manager');
      const hrManager = managers.find((m) => /hr/i.test(m.designation)) || managers[0];
      const pms = managers.filter((m) => !/hr/i.test(m.designation));
      const employees = people.filter((p) => p.role === 'employee');
      const demoManager = managers[0], demoEmployee = employees[0];
      // last three employees are recent joiners
      employees.slice(-3).forEach((e, i) => { e.joiningDate = daysAgo(6 + i * 14); });
      // onboarding checklists: everyone finished, except the three recent joiners who are still in progress
      const doneCount = new Map(employees.slice(-3).map((e, i) => [e._id, [1, 3, 5][i]]));
      people.forEach((p) => {
        const n = doneCount.has(p._id) ? doneCount.get(p._id) : 99;
        p.onboarding = D.ONBOARDING.map((title, k) => ({ title, done: k < n, doneAt: k < n ? new Date(new Date(p.joiningDate).getTime() + (k + 1) * 864e5) : undefined }));
      });
      let rr = 0;
      people.forEach((p) => {
        if (p.role === 'admin') return;
        if (p.role === 'manager') p.reportingManager = admin._id;
        else p.reportingManager = /hr|recruiter/i.test(p.designation) ? hrManager._id : pms[rr++ % pms.length]._id;
      });
      people.forEach((p) => { p.createdAt = p.joiningDate; p.updatedAt = p.joiningDate; });
      const byId = Object.fromEntries(people.map((p) => [String(p._id), p]));
      const nonHr = employees.filter((e) => !/hr|recruiter/i.test(e.designation));

      // departments (heads = first manager of that department, else first person)
      def.departments.forEach((n) => {
        const inDept = people.filter((p) => p.deptName === n);
        const head = inDept.find((p) => p.role !== 'employee') || inDept[0];
        bag.Department.push({ _id: deptId[n], ...base, name: n, description: `${n} department of ${def.name}`, head: head?._id || null });
      });

      // ---------- clients & projects ----------
      const projects = [];
      def.projects.forEach((pd, i) => {
        const [name, clientName, status, start, deadline, priority, budget, modules, description] = pd;
        const clientId = oid();
        const slug = clientName.toLowerCase().replace(/[^a-z]/g, '');
        bag.Client.push({ _id: clientId, ...base, name: clientName, industry: def.industry === 'Digital Marketing' ? 'Retail & Consumer' : 'Enterprise', contactName: `${pick(D.FIRST)} ${pick(D.LAST)}`, email: `contact@${slug}.demo`, phone: `+91 97${int(10, 99)}0 ${int(10000, 99999)}` });
        const manager = pms[i % pms.length];
        const members = [manager, ...sample(nonHr.filter((e) => e._id !== manager._id), int(5, 7))];
        if (i === 0) { [demoEmployee].forEach((d) => { if (!members.includes(d)) members.push(d); }); }
        else if (i % 2 === 0 && !members.includes(demoEmployee)) members.push(demoEmployee);
        const project = {
          _id: oid(), ...base, code: `PRJ-${String(i + 1).padStart(3, '0')}`, name, description,
          topic: (D.PROJECT_META[name] || [''])[0], technologies: (D.PROJECT_META[name] || [null, []])[1], workScope: modules, client: clientId, manager: manager._id,
          members: members.map((m) => m._id), status, priority, startDate: new Date(start), deadline: new Date(deadline), budget,
          comments: [
            { user: manager._id, text: `Kick-off done with ${clientName}. Scope and milestones are shared in Documents.`, createdAt: new Date(new Date(start).getTime() + 2 * 864e5) },
            { user: pick(members)._id, text: 'Demo note: updates and blockers are tracked on the Kanban board.', createdAt: daysAgo(int(1, 8)) },
          ],
          createdAt: new Date(start), updatedAt: daysAgo(int(0, 3)), _modules: modules, _members: members,
        };
        projects.push(project);
      });

      // ---------- tasks ----------
      const mix = {
        Completed: [['completed', 100]], Planning: [['todo', 80], ['in_progress', 20]],
        'In Progress': [['completed', 35], ['in_progress', 30], ['review', 10], ['todo', 25]],
        Review: [['completed', 60], ['review', 30], ['in_progress', 10]], 'On Hold': [['completed', 30], ['in_progress', 20], ['todo', 50]],
      };
      const tasks = [];
      projects.forEach((p) => {
        const N = p._modules.length + 2;
        const crew = shuffle(p._members.filter((m) => m.role === 'employee'));
        const titles = new Set();
        const span = p.deadline - p.startDate;
        for (let i = 0; i < N; i++) {
          const m = p._modules[i % p._modules.length];
          const assignee = crew[i % crew.length];
          const rule = D.TASK_BY_DESIGNATION.find(([rx]) => rx.test(assignee.designation));
          let title = rule ? rule[1](m) : `Work on ${m}`;
          title = title.charAt(0).toUpperCase() + title.slice(1);
          if (titles.has(title)) title += ' - phase 2';
          titles.add(title);
          const status = weighted(mix[p.status]);
          const due = new Date(p.startDate.getTime() + (span * (i + 1)) / N + int(-2, 2) * 864e5);
          const est = int(4, 40);
          let completedAt = null;
          if (status === 'completed') {
            completedAt = new Date(Math.min(due.getTime() + (chance(0.2) ? int(1, 3) : -int(0, 3)) * 864e5, NOW.getTime() - 864e5));
            if (completedAt < p.startDate) completedAt = new Date(p.startDate.getTime() + 864e5);
          }
          const created = new Date(Math.min(p.startDate.getTime() + int(0, 4) * 864e5, NOW.getTime() - 36e5));
          tasks.push({
            _id: oid(), ...base, project: p._id, title, description: `Deliver "${m}" for ${p.name} as per the agreed requirements. This is fictional demo data.`,
            assignee: assignee._id, createdBy: p.manager, status, priority: weighted([['Low', 15], ['Medium', 45], ['High', 30], ['Critical', 10]]),
            dueDate: due, estimatedHours: est,
            actualHours: status === 'completed' ? Math.round(est * (0.8 + rand() * 0.5)) : status === 'todo' ? 0 : Math.round(est * (0.3 + rand() * 0.6)),
            completedAt, createdAt: created, updatedAt: completedAt || created,
            comments: chance(0.2) ? [{ user: p.manager, text: pick(['Please keep the UI consistent with the style guide.', 'Client wants this prioritised this week.', 'Looks good, move to review when ready.', 'Blocked on client content - will follow up.']), createdAt: daysAgo(int(1, 10)) }] : [],
          });
        }
      });
      projects.forEach((p) => { delete p._modules; delete p._members; });

      // ---------- leaves ----------
      const leaves = [];
      const demoReportees = employees.filter((e) => String(e.reportingManager) === String(demoManager._id));
      const approver = (u) => byId[String(u.reportingManager)];
      const mkLeave = (u, type, fromDay, len, status, reason) => {
        const from = at(fromDay, 0), to = new Date(from); to.setDate(to.getDate() + len - 1); to.setHours(23, 59, 59, 999);
        const days = weekdays(from, to);
        if (days < 1) return;
        leaves.push({ _id: oid(), ...base, user: u._id, type, from, to, days, reason, status, reviewedBy: status === 'Pending' ? undefined : approver(u)?._id, reviewNote: status === 'Rejected' ? 'Project deadline this week. Please reschedule.' : '', createdAt: new Date(from.getTime() - 5 * 864e5), updatedAt: new Date(from.getTime() - 4 * 864e5) });
      };
      const pool = shuffle(employees.filter((e) => e !== demoEmployee));
      [['Casual', 'Family function'], ['Sick', 'Viral fever and rest'], ['Earned', 'Vacation with family'], ['Casual', 'Personal work'], ['Sick', 'Dental procedure']].forEach(([t, r], i) => mkLeave(pool[i], t, daysAgo(int(12, 55)), int(1, 3), 'Approved', r));
      mkLeave(pool[5], 'Casual', daysAgo(20), 1, 'Rejected', 'Personal errand');
      mkLeave(pool[6], 'Earned', daysAgo(30), 2, 'Rejected', 'Short trip');
      mkLeave(demoEmployee, 'Sick', daysAgo(25), 1, 'Approved', 'Fever');
      const pendingUsers = [...demoReportees.filter((e) => e !== demoEmployee).slice(0, 3), pool[7]].filter(Boolean);
      pendingUsers.forEach((u, i) => mkLeave(u, ['Casual', 'Earned', 'Sick', 'Casual'][i], daysAhead(int(4, 14)), int(1, 3), 'Pending', ['Sister\'s wedding', 'Planned vacation', 'Medical check-up', 'Moving to a new house'][i]));
      const approvedLeaves = leaves.filter((l) => l.status === 'Approved');

      // ---------- attendance (last ~11 weeks) ----------
      const todayKey = dateKey(NOW);
      people.forEach((p) => {
        for (let i = 76; i >= 0; i--) {
          const d = daysAgo(i, 0);
          if (isWeekend(d) || d < at(p.joiningDate, 0)) continue;
          const key = dateKey(d);
          if (approvedLeaves.some((l) => String(l.user) === String(p._id) && d >= at(l.from, 0) && d <= l.to)) continue;
          if (key === todayKey) {
            // today: leave the three demo accounts NOT checked in so visitors can try check-in
            if ([demoManager, demoEmployee, admin].includes(p) || chance(0.25)) continue;
            const inAt = at(d, 9, int(0, 25) + 5);
            if (inAt > NOW) continue;
            bag.Attendance.push({ ...base, user: p._id, date: key, checkIn: inAt, status: 'Present', workHours: 0 });
            continue;
          }
          if (chance(0.03)) continue; // occasional absence (no record)
          const r = rand();
          const status = r < 0.82 ? 'Present' : r < 0.93 ? 'Late' : 'Half-day';
          const inAt = status === 'Late' ? at(d, 10, int(5, 50)) : at(d, 9, int(10, 55));
          const hrs = status === 'Half-day' ? 3 + rand() : 8 + rand() * 1.5;
          const outAt = new Date(inAt.getTime() + hrs * 36e5);
          bag.Attendance.push({ ...base, user: p._id, date: key, checkIn: inAt, checkOut: outAt, workHours: Math.round(hrs * 100) / 100, status, createdAt: inAt, updatedAt: outAt });
        }
      });

      // ---------- meetings ----------
      def.meetings.forEach((title, i) => {
        const organizer = i === 0 ? demoManager : pick([...pms, admin]);
        const start = i < 3 ? daysAgo(2 + i * 3, i % 2 ? 15 : 10) : i === 3 ? (() => { const t = at(NOW, 17, 0); return t > NOW ? t : daysAhead(1, 11); })() : daysAhead(1 + (i - 3) * 2, i % 2 ? 15 : 11);
        const parts = new Set([admin._id, demoManager._id, ...sample(employees, int(4, 7)).map((e) => e._id)]);
        if (i % 2 === 0) parts.add(demoEmployee._id);
        parts.delete(organizer._id);
        bag.Meeting.push({ _id: oid(), ...base, title, agenda: `Agenda: progress updates, blockers and next steps for ${title.toLowerCase()}. (Demo meeting)`, organizer: organizer._id, participants: [...parts], project: chance(0.6) ? pick(projects)._id : null, start, end: new Date(start.getTime() + (title.includes('Stand') || title.includes('Scrum') ? 30 : 60) * 6e4), location: pick(['Google Meet', 'Conference Room A', 'Zoom', 'Board Room']), createdAt: new Date(start.getTime() - 3 * 864e5) });
      });

      // ---------- announcements ----------
      D.ANNOUNCEMENTS(def, hrManager.name).forEach(([title, category, body, pinned], i) => {
        const when = daysAgo(2 + i * 5, 11);
        bag.Announcement.push({ ...base, title, category, body, pinned, isPublic: i >= 3, author: i === 3 ? hrManager._id : admin._id, createdAt: when, updatedAt: when });
      });

      // ---------- documents (real small files stored in GridFS so downloads work) ----------
      for (let i = 0; i < D.DOCS.length; i++) {
        const [title, category, visibility, summary] = D.DOCS[i];
        const content = `# ${title}\n\n${def.name}\n\n> FICTIONAL DEMO DOCUMENT - generated by the WorkSphere seed script. Not a real policy.\n\n## Summary\n${summary}\n\n## Details\n1. This document demonstrates permission-based document access (visibility: ${visibility}).\n2. Employees only see documents marked for everyone; managers also see manager documents; only admins see admin documents.\n3. Last reviewed: ${NOW.toDateString()}.\n`;
        const originalName = `${title.replace(/[^A-Za-z0-9]+/g, '-')}.md`;
        const buf = Buffer.from(content);
        const fileId = await saveBuffer(buf, originalName, { companyId: String(companyId), demo: true });
        const when = daysAgo(10 + i * 6, 12);
        bag.Document.push({ ...base, title, description: summary, category, visibility, fileId, originalName, mimetype: 'text/markdown', size: buf.length, uploadedBy: /leave|handbook|onboarding|conduct|work from/i.test(title) ? hrManager._id : admin._id, createdAt: when, updatedAt: when });
      }

      // ---------- goals & feedback ----------
      const goalTitles = ['Complete advanced certification', 'Improve code review turnaround', 'Mentor a new joiner', 'Reduce production bugs by 20%', 'Deliver two features before deadline', 'Learn a new tool for the team', 'Improve client satisfaction score'];
      [...employees, ...pms].forEach((u) => {
        const progress = int(10, 95);
        bag.Goal.push({ ...base, user: u._id, title: pick(goalTitles), description: 'Quarterly goal (demo data).', progress, dueDate: daysAhead(int(20, 90)), status: progress > 0 ? 'In Progress' : 'Not Started', createdAt: daysAgo(int(10, 50)) });
      });
      const monthKey = (offset) => { const d = new Date(NOW.getFullYear(), NOW.getMonth() - offset, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
      employees.forEach((e) => {
        [1, 0].forEach((off) => {
          if (off === 0 && !chance(0.5)) return;
          bag.Feedback.push({ ...base, user: e._id, givenBy: e.reportingManager, month: monthKey(off), rating: weighted([[3, 20], [4, 45], [5, 35]]), comment: pick(['Great ownership and communication.', 'Consistently delivers on time.', 'Needs to improve estimation, otherwise solid.', 'Very helpful to teammates.', 'Strong quality of work this month.']), createdAt: daysAgo(off === 1 ? 20 : 3) });
        });
      });

      // ---------- timesheets ----------
      nonHr.forEach((e) => {
        const mine = projects.filter((p) => p.members.some((m) => String(m) === String(e._id)) && p.status !== 'Completed');
        if (!mine.length) return;
        for (let i = 14; i >= 1; i--) {
          const d = daysAgo(i, 0);
          if (isWeekend(d) || d < at(e.joiningDate, 0)) continue;
          bag.Timesheet.push({ ...base, user: e._id, project: pick(mine)._id, date: d, hours: pick([6, 6.5, 7, 7.5, 8, 8.5]), description: pick(['Feature development', 'Bug fixing', 'Code review and testing', 'Client call and requirement clarification', 'Design iterations', 'Documentation']), status: i > 7 ? 'Approved' : 'Submitted', reviewedBy: i > 7 ? e.reportingManager : undefined, createdAt: d });
        }
      });

      // ---------- expenses ----------
      const expPool = shuffle(employees);
      D.EXPENSES.slice(0, 8).forEach(([title, category, [lo, hi]], i) => {
        const u = i < 3 && demoReportees[i] ? demoReportees[i] : expPool[i];
        const status = i < 3 ? 'Pending' : i === 6 ? 'Rejected' : 'Approved';
        bag.Expense.push({ ...base, user: u._id, title, category, amount: int(lo, hi), date: daysAgo(int(1, 40)), description: 'Demo expense claim.', status, reviewedBy: status === 'Pending' ? undefined : approver(u)?._id, createdAt: daysAgo(int(1, 40)) });
      });

      // ---------- help desk ----------
      D.TICKETS.forEach(([subject, category, priority, description, status], i) => {
        const creator = i === 0 || i === 3 ? demoEmployee : pick(employees);
        const resolved = ['Resolved', 'Closed'].includes(status);
        bag.Ticket.push({ ...base, code: `HD-${String(i + 1).padStart(3, '0')}`, subject, category, priority, description, status, createdBy: creator._id, assignedTo: status === 'Open' ? null : admin._id,
          resolution: resolved ? 'Checked and fixed. Please reopen the ticket if the problem returns.' : '', resolvedAt: resolved ? daysAgo(1) : undefined, createdAt: daysAgo(2 + i * 2), updatedAt: daysAgo(i) });
      });

      // ---------- chat ----------
      const lines = ['Good morning team! ☀️', 'Stand-up in 10 minutes.', 'Staging build is green ✅', 'Can someone review my PR?', 'Client approved the latest designs 🎉', 'Reminder: submit timesheets by Friday.', 'Lunch order for the team at 1 PM?', 'Deployment window tonight at 9 PM.', 'Great work on the release everyone!', 'Please update your task status on the board.'];
      for (let i = 0; i < 12; i++) bag.Message.push({ ...base, room: 'general', sender: pick(people)._id, text: lines[i % lines.length], createdAt: new Date(NOW.getTime() - (13 - i) * 3 * 36e5) });
      projects.slice(0, 3).forEach((p) => {
        const crew = [p.manager, ...p.members];
        ['Kicked off the sprint - tasks are on the board.', 'I picked up my tasks, starting today.', 'Need clarification on the acceptance criteria.', 'Updated the ticket, please check.', 'Demo to client on Friday, let us be ready.', 'Moving mine to Review now.'].forEach((t, i) => bag.Message.push({ ...base, room: `project:${p._id}`, sender: crew[i % crew.length], text: t, createdAt: new Date(NOW.getTime() - (8 - i) * 5 * 36e5) }));
      });

      // ---------- notifications ----------
      const noteTpl = [['New task assigned', 'task'], ['Deadline approaching', 'deadline'], ['Task status changed', 'task'], ['New announcement', 'announcement'], ['Meeting invitation', 'meeting'], ['Leave approved', 'success'], ['Timesheet approved', 'success'], ['Added to a project', 'info']];
      [demoManager, demoEmployee, admin, ...sample(employees, 8)].forEach((u, idx) => {
        for (let i = 0; i < (idx < 3 ? 8 : 3); i++) {
          const [title, type] = noteTpl[(i + idx) % noteTpl.length];
          const t = pick(tasks.filter((x) => String(x.assignee) === String(demoEmployee._id)).concat(tasks.slice(0, 5)));
          bag.Notification.push({ ...base, user: u._id, title, message: `${title}: ${t.title}`, type, link: `/projects/${t.project}`, read: i > 3, createdAt: new Date(NOW.getTime() - (i * 7 + idx) * 36e5) });
        }
      });

      // ---------- activity log ----------
      projects.forEach((p) => bag.ActivityLog.push({ ...base, user: p.manager, action: 'create', entity: 'Project', entityId: p._id, message: `${byId[String(p.manager)].name} created project "${p.name}"`, createdAt: p.createdAt }));
      sample(tasks, 22).forEach((t) => {
        const who = byId[String(t.assignee)];
        bag.ActivityLog.push({ ...base, user: t.assignee, action: 'update', entity: 'Task', entityId: t._id, message: `${who.name} updated task "${t.title}" to ${t.status.replace('_', ' ')}`, createdAt: t.completedAt || t.updatedAt });
        bag.ActivityLog.push({ ...base, user: t.createdBy, action: 'create', entity: 'Task', entityId: t._id, message: `${byId[String(t.createdBy)].name} assigned "${t.title}" to ${who.name}`, createdAt: t.createdAt });
      });
      leaves.filter((l) => l.status !== 'Pending').forEach((l) => bag.ActivityLog.push({ ...base, user: l.reviewedBy, action: l.status === 'Approved' ? 'approve' : 'reject', entity: 'Leave', entityId: l._id, message: `${byId[String(l.reviewedBy)].name} ${l.status.toLowerCase()} a leave request of ${byId[String(l.user)].name}`, createdAt: new Date(l.from.getTime() - 3 * 864e5) }));
      bag.Document.filter((d) => String(d.companyId) === String(companyId)).forEach((d) => bag.ActivityLog.push({ ...base, user: d.uploadedBy, action: 'upload', entity: 'Document', message: `${byId[String(d.uploadedBy)].name} uploaded "${d.title}"`, createdAt: d.createdAt }));
      for (let i = 0; i < 12; i++) { const u = pick(people); bag.ActivityLog.push({ ...base, user: u._id, action: 'login', entity: 'Auth', message: `${u.name} logged in`, createdAt: new Date(NOW.getTime() - int(1, 200) * 36e5) }); }

      // strip helper-only fields and queue
      people.forEach((p) => { delete p.deptName; });
      reviewAuthors.push({ companyId, name: def.name, list: employees.slice(0, 4) });
      bag.User.push(...people); bag.Project.push(...projects); bag.Task.push(...tasks); bag.Leave.push(...leaves);
      bag.Company.push({ _id: companyId, ...def.profile, verified: true, verifiedAt: NOW, name: def.name, slug: def.slug, industry: def.industry, location: def.location, description: def.description, brandColor: def.color, plan: def.slug === 'technova' ? 'Enterprise' : 'Pro', status: 'active', isDemo: true, website: `https://${def.slug}.demo` });
    }

    // public reviews: each demo company is reviewed by employees of the OTHER demo companies (never their own)
    reviewAuthors.forEach((target) => {
      const others = reviewAuthors.filter((o) => o.companyId !== target.companyId).flatMap((o) => o.list.slice(0, 2).map((u) => ({ u, from: o.name })));
      others.slice(0, 4).forEach(({ u, from }, i) => {
        const [rating, title, text] = D.REVIEW_TEXTS[i % D.REVIEW_TEXTS.length];
        bag.Review.push({ company: target.companyId, author: u._id, authorName: u.name.split(' ')[0], authorCompany: from, rating, title, text: `${text} (Demo review)`, isDemo: true, createdAt: daysAgo(3 + i * 4), updatedAt: daysAgo(3 + i * 4) });
      });
    });

    // children first, companies LAST: a Company document only exists once everything else was stored successfully
    for (const name of Object.keys(bag).filter((n) => n !== 'Company')) {
      if (bag[name].length) await M[name].insertMany(bag[name], { ordered: false });
      counts[name] = bag[name].length;
    }
    await M.Company.insertMany(bag.Company);
    counts.Company = bag.Company.length;
  } catch (e) {
    await wipeDemo(false);
    throw e;
  }
  return { seeded: true, counts };
}

async function ensureSuperAdmin() {
  if (await M.User.exists({ role: 'superadmin' })) return;
  await M.User.create({ name: 'Platform Admin', email: 'superadmin@worksphere.demo', password: await bcrypt.hash(DEMO_PASSWORD, 10), role: 'superadmin', designation: 'Platform Operator', avatarColor: '#111827', isDemo: true });
}

/** Remove every record flagged isDemo (including data created by demo visitors) + demo upload folders. Real companies are untouched. */
async function wipeDemo(keepSuper = true) {
  const files = await M.Document.find({ isDemo: true }).select('fileId').lean();
  for (const f of files) await removeFile(f.fileId);
  for (const [name, Model] of Object.entries(M)) {
    const filter = name === 'User' && keepSuper ? { isDemo: true, role: { $ne: 'superadmin' } } : { isDemo: true };
    await Model.deleteMany(filter);
  }
}

async function resetDemo() {
  await wipeDemo(true);
  const r = await seedDemo();
  return { counts: r.counts };
}

module.exports = { seedReference, seedDemo, resetDemo, wipeDemo, DEMO_PASSWORD };
