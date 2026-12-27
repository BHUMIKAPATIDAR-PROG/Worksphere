# WorkSphere - Enterprise Multi-Company Management Platform

A multi-tenant **MERN** application where many companies share one platform but each gets a completely private workspace. Built for IT/software teams: people, projects, Kanban tasks, attendance, leave, meetings, real-time chat, documents, performance, timesheets, expenses, analytics and audit logs.

**Live demo:** https://worksphere-rosy-zeta.vercel.app (hosted on a free tier, so the first request can be slow)

![WorkSphere company sign-up page](docs/screenshots/worksphere-login.png)

> All seeded companies, employees, clients and numbers are **fictional demo data** (clearly labelled in the UI).

**Stack:** MongoDB + Mongoose · Express.js · React 18 (Vite, plain JavaScript, pure CSS) · Node.js 22 · Socket.IO · JWT + bcrypt · Recharts · Jest + Supertest. No TypeScript, Redux, Tailwind or Bootstrap.

## Two products in one
1. **Company Discovery Platform** (public + on every dashboard): search any company ("MERN Stack companies in Indore", "Infosys", "TechNova"), filters (industry, location, size, founded year, work mode, technology, service, hiring), full profile with CEO, HQ and locations, work culture and values, benefits, leadership, history, careers and LinkedIn links. Network stats, industries, recently joined, trending profiles and public announcements. Internal data is never exposed.
2. **Private Enterprise Workspace**: employees, departments, onboarding, attendance, leave, projects with attachments, Kanban tasks, meetings, chat, timesheets, expenses, performance and analytics - isolated per company.

Also included: company **verification** badge and public **reviews**, a **help desk**, **Free/Pro/Enterprise plans** with enforced employee limits (simulated billing), **task attachments** and **employee onboarding** checklists. See `docs/PHASES.md` for the phase-by-phase map.

## Highlights
- **Multi-tenant isolation on the backend** - `companyId` on every record, taken from the logged-in user (never from the client); references (project, assignee...) are verified to belong to the same company; chat rooms, search, exports and file downloads are tenant-checked.
- **4 roles with RBAC** - Super Admin (platform), Company Admin, Project Manager, Employee - enforced in the API, not just hidden in the UI.
- **Real workflows** - employee moves a task to *Review*, manager *approves* it; leave with balance + overlap checks and approval; timesheet and expense approvals; check-in/out with late/half-day rules.
- **Real-time** - Socket.IO chat (company, project and direct rooms, typing, online presence) and live notifications.
- **Numbers are never hard-coded** - dashboards, project progress, performance score and analytics are calculated from database records.
- **Demo mode + live registration** - 3 pre-seeded companies (70 employees, 167 tasks, attendance, leaves, ...), role-based one-click demo login (turned off on the live demo), idempotent seeding and a one-click demo reset; anyone can also register a real company.
- **Clickable dashboard cards** - each number opens the real records behind it (employees with department and mobile number, active projects with topic, technologies and work scope, tasks, meetings, attendance, approvals).
- Responsive UI with light/dark theme, global search, pagination, filters, modals, loading/empty/error states.

## Quick start (local)
Prerequisites: Node 18+ (22 recommended) and MongoDB (local or a free Atlas cluster).
```bash
npm run install:all
cp server/.env.example server/.env      # set MONGO_URI (and JWT_SECRET)
npm run dev:server                       # API on http://localhost:5000  (demo data is seeded automatically on first start)
npm run dev:client                       # app on http://localhost:5173
```
Or everything in Docker: `docker compose up --build` -> http://localhost:5000

## Demo logins
On the login page, open **Sign in**, choose a company and a position, then enter the matching email. One-click demo login works only when `DEMO_MODE=true`. Password for the company demo accounts below: `Demo@12345`

| Company | Admin | Project Manager | Employee |
|---|---|---|---|
| TechNova Solutions (IT Services) | admin@technova.demo | manager@technova.demo | employee@technova.demo |
| PixelCraft Digital (Marketing) | admin@pixelcraft.demo | manager@pixelcraft.demo | employee@pixelcraft.demo |
| CodeBridge Technologies (Software) | admin@codebridge.demo | manager@codebridge.demo | employee@codebridge.demo |

## Scripts
| Command | What it does |
|---|---|
| `npm run seed` | Seed demo data (does nothing if it already exists - no duplicates) |
| `npm run seed:reset` | Wipe all demo data and rebuild it (real companies untouched) |
| `npm test` | API tests: seeding, auth, **tenant isolation**, RBAC, workflows, dashboards, super admin, demo reset |
| `npm run build` | Production build of the React app |

## Architecture

```mermaid
flowchart LR
  A[React + Vite client] -->|REST with JWT| B[Express API]
  A <-->|Socket.IO| B
  B --> C[Auth, role and tenant middleware]
  C --> D[Routes and CRUD factory]
  D --> E[(MongoDB + GridFS)]
```

**Request flow:** `protect` verifies the JWT and reloads the user, `requireTenant` sets `req.companyId` from that user, `authorize` checks the role, and queries are filtered by that company ID.

**Main relationships:** Company has many Users, Departments and Projects. A Project has a manager, members and Tasks. A Task has an assignee and comments.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `MONGO_URI` | server | MongoDB connection string |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | server | Token signing and lifetime |
| `PORT`, `NODE_ENV`, `TZ` | server | Runtime settings |
| `CLIENT_URL` | server | Allowed frontend origins (CORS and Socket.IO) |
| `AUTO_SEED`, `DEMO_MODE` | server | Demo data and one-click demo login |
| `DNS_SERVERS` | server | Optional fix for Atlas SRV lookup errors |
| `VITE_API_URL` | client | API URL when hosted on a separate domain |

## Security

- Passwords hashed with bcrypt; JWT sent as a Bearer token
- Role and tenant checks on the server
- Field whitelisting and company checks on referenced IDs in the CRUD factory
- Helmet, CORS origin list and rate limiting
- File downloads require authentication and a permission check

## Folder structure
```
worksphere/
├─ server/
│  ├─ src/
│  │  ├─ models/        20 Mongoose models (tenant data is scoped by companyId)
│  │  ├─ middleware/    auth (JWT, RBAC, tenant), error handler
│  │  ├─ utils/         crud.js (tenant-safe CRUD factory), scopes, notify, activity log, GridFS storage, scheduler
│  │  ├─ routes/        one file per module (auth, users, projects, tasks, attendance, leaves, chat, ...)
│  │  ├─ seed/          data.js (fictional data) + index.js (idempotent seeding, reset)
│  │  ├─ socket.js      Socket.IO (JWT auth, company rooms, chat, presence)
│  │  ├─ app.js / server.js
│  ├─ tests/            Jest + Supertest
│  └─ .env.example
├─ client/
│  ├─ src/
│  │  ├─ pages/         Login/Register, dashboards, Employees, Projects, Kanban, Attendance, Leaves, Chat, ...
│  │  ├─ components/    ResourcePage (config-driven tables+forms), Kanban, Layout, charts, ui
│  │  ├─ api.js, context.jsx, socket.js, styles.css (pure CSS design system)
│  ├─ vercel.json, .env.example
├─ docs/  API.md · DEPLOYMENT.md · PROJECT_GUIDE.md (Hinglish: poora project simple words me)
├─ render.yaml · Dockerfile · docker-compose.yml
```

## Testing

The server has Jest + Supertest tests in `server/tests` for seeding, authentication, tenant isolation, role permissions and workflows. They use `mongodb-memory-server`, which downloads a MongoDB binary on first run. There are no frontend tests yet.

## Documentation
- **docs/PROJECT_GUIDE.md** - how everything works in simple words, interview Q&A, resume bullets, ideas to extend
- **docs/API.md** - every endpoint, role and rule
- **docs/DEPLOYMENT.md** - step by step: Atlas + Render + Vercel (+ Docker)

## Known limitations
- Forgot-password returns the reset link only in development; no email provider is configured (add Nodemailer/Resend for production).
- Reports export as CSV (opens in Excel); PDF export is not included.
- Socket.IO runs on a single server instance; scaling horizontally needs the Redis adapter.
- Input validation is written by hand in the routes; there is no schema validation library.
- Changing a password does not invalidate tokens that were already issued.
- In production the password reset token is written to the server log until an email provider is added.
- New employees get a default temporary password if the admin does not set one.
- Uploads are checked by file extension, not file content.
- The JWT is stored in localStorage, so an XSS bug could expose it.
- There is no CI workflow or frontend test suite.
- Render's free plan sleeps after 15 minutes of inactivity (first request is slow).
