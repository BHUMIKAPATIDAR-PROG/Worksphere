# Build phases and where each is implemented

| Phase | Scope | Where / status |
|---|---|---|
| 1 | Architecture, setup, DB, auth, roles, multi-tenant foundation | `server/src/app.js`, `middleware/auth.js`, `utils/crud.js` (tenant-safe CRUD), `models/*` - done |
| 2 | Public discovery: directory, profiles, search, filters, **verification, reviews** | `routes/public.js`, `routes/reviews.js`, `components/CompanyDirectory.jsx`; super admin verifies companies and hides reviews - done |
| 3 | Private workspace, company management, **memberships**, departments, employees, onboarding | `routes/company.js`, `users.js`, `departments.js`; membership = user belongs to one company with a role and active/inactive status, created by admin invite (Add employee). **Not built:** one login belonging to several companies |
| 4 | Projects, Kanban, task comments, **task attachments** | `routes/projects.js`, `tasks.js`, `documents.js` (`task` field), `components/Kanban.jsx` - done |
| 5 | Real-time chat, notifications | `socket.js`, `routes/chat.js`, `notifications.js` - done |
| 6 | Attendance, leave, meetings, announcements | `routes/attendance.js`, `leaves.js`, `meetings.js`, `announcements.js` - done |
| 7 | Documents, performance, timesheets, expenses, clients, **help desk** | `routes/documents.js`, `goals.js`, `feedback.js`, `timesheets.js`, `expenses.js`, `clients.js`, `tickets.js` - done |
| 8 | Analytics, reports, activity logs, Super Admin, **subscriptions** | `routes/analytics.js`, `export.js`, `activity.js`, `super.js`, `utils/plans.js` (Free / Pro / Enterprise, employee limits enforced; **billing is simulated**, no payment gateway) |
| 9 | Demo data, demo portal, seeding, workflows | `seed/`, login "Demo portal" tab - done |
| 10 | Security + isolation tests | `server/tests/api.test.js` (written; run `npm test` on your machine / CI) |
| 11 | Production prep, README, GitHub, deployment | `README.md`, `docs/DEPLOYMENT.md`, `render.yaml`, `Dockerfile`; pushing to GitHub needs your own account (commands in DEPLOYMENT.md) |
