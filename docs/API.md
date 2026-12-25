# WorkSphere API reference

Base URL: `http://localhost:5000/api` (production: your Render URL + `/api`).
All endpoints return JSON. Errors look like `{ "message": "Human readable text" }` with the proper HTTP status (400 validation, 401 not logged in, 403 not allowed, 404 not found, 409 duplicate).

**Authentication:** send `Authorization: Bearer <token>` (token comes from login / register / demo-login).
**Multi-tenancy:** the company is taken from the logged-in user in the database - it is never read from the request. So you never send a `companyId`, and one company can never see another company's data.
**Roles:** `superadmin` (platform), `admin` (company admin), `manager` (project manager), `employee`.

## List endpoints (all modules)
`GET /<resource>?page=1&limit=10&q=search&sort=-createdAt&<filter>=value` returns
`{ data: [...], total, page, pages, limit }`. `limit` max 500 (200 for attendance). Filter value `all` is ignored, `me` means the current user.

## Auth - `/auth`
| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create a company workspace + first admin (`companyName, industry, location, name, email, password`) |
| POST | `/auth/login` | public | `{ email, password }` -> `{ token, user, company }` |
| POST | `/auth/demo-login` | public (demo mode) | `{ company: "technova", role: "admin|manager|employee|superadmin" }` - only for seeded demo accounts |
| GET | `/auth/me` | any | Current user + company |
| PUT | `/auth/profile` | any | Update own name, phone, skills |
| PUT | `/auth/change-password` | any | `{ currentPassword, newPassword }` |
| POST | `/auth/forgot-password` | public | Creates a 30 min reset token (returned only when `NODE_ENV != production`) |
| POST | `/auth/reset-password` | public | `{ token, password }` |

## Demo - `/demo`
| GET | `/demo/companies` | public | Companies + demo accounts for the login page selector |
|---|---|---|---|
| POST | `/demo/reset` | demo admin | Wipes all `isDemo` data and re-seeds. Real companies are never touched |

## Resources (CRUD)
| Resource | List/Read | Create | Update | Delete | Notes |
|---|---|---|---|---|---|
| `/users` (employees) | all | admin | admin | admin | filters: department, role, status, reportingManager. `POST /users/:id/reset-password` (admin). Cannot deactivate/demote yourself or the last admin |
| `/departments` | all | admin | admin | admin | returns `memberCount`; cannot delete a department that has employees |
| `/clients` | all | admin, manager | admin, manager | admin | returns `projectCount` |
| `/projects` | admin: all; others: own/member | admin, manager | admin or its manager | admin | returns `progress`, `taskCount`, `doneCount`, `overdueCount` computed from tasks. `POST /projects/:id/comments` |
| `/tasks` | admin all; manager: own projects; employee: own + project tasks | admin, manager | staff: all fields; employee: only own task `status`/`actualHours` (cannot set `completed`) | admin, manager | filters: project, status, priority, assignee, `overdue=true`. `POST /tasks/:id/comments` |
| `/meetings` | participants/organizer (admin all) | any | organizer/admin | organizer/admin | `when=upcoming|past`; participants get notifications |
| `/announcements` | all | admin, manager | author/admin | author/admin | creating notifies the whole company |
| `/documents` | by visibility (`all`/`managers`/`admin`) + project membership | any (multipart) | uploader/admin | uploader/admin | `POST` multipart: `file` (max 10 MB, whitelisted types) + `title, category, visibility, project, description`. `GET /documents/:id/download` |
| `/goals` | own / team / all | any | owner/staff | owner/staff | progress 0-100, 100 = Achieved |
| `/feedback` | own / team / all | admin, manager | giver/admin | giver/admin | rating 1-5, month `YYYY-MM` |
| `/timesheets` | own / team / all | any | owner while Submitted | owner while Submitted / admin | `PUT /timesheets/:id/review` `{status: Approved|Rejected}` (admin, manager of team) |
| `/expenses` | own / team / all | any | owner while Pending | owner while Pending / admin | `PUT /expenses/:id/review` |
| `/leaves` | own / team / all | `POST /leaves` (self) | - | - | `GET /leaves/balance`, `PUT /leaves/:id/review` `{status, note}`, `PUT /leaves/:id/cancel`. Weekdays only, balance + overlap checked |
| `/activity` | own / team / all | - | - | - | read-only audit trail, filters: action, entity, user |

## Attendance - `/attendance`
`GET /attendance/today`, `POST /attendance/check-in` (late after company `lateAfter`), `POST /attendance/check-out` (<4 h = Half-day), `GET /attendance` (list), `GET /attendance/calendar?month=YYYY-MM&user=`, `GET /attendance/summary?month=` (staff), `POST /attendance/mark` (staff, manual correction).

## Chat - `/chat` and Socket.IO
REST: `GET /chat/rooms`, `GET /chat/messages?room=&before=`, `POST /chat/messages {room,text}`.
Rooms: `general`, `project:<projectId>`, `dm:<userIdA>:<userIdB>`.
Socket.IO (connect with `auth: { token }`): emit `chat:join`, `chat:leave`, `chat:send {room,text}`, `chat:typing`; receive `chat:message`, `chat:typing`, `presence` (online user ids) and `notification`. Every room is checked on the server (same company + membership).

## Notifications - `/notifications`
`GET /notifications?page=&unread=true`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id`, `DELETE /notifications` (clear read).

## Insights
`GET /dashboard` (shape depends on role), `GET /analytics` (admin, manager), `GET /analytics/performance?month=YYYY-MM`, `GET /search?q=` (people, projects, tasks, documents, announcements - role scoped), `GET /export/:type` CSV (`projects, tasks, attendance, leaves, expenses, timesheets`, `employees` = admin only), `GET /company`, `PUT /company` (admin: name, work hours, leave policy).

## Platform (superadmin only) - `/super`
`GET /super/stats`, `GET /super/companies`, `PUT /super/companies/:id {status, plan}`, `DELETE /super/companies/:id` (not for demo companies). Only totals - never a company's private records.

## Public company directory (no login)
Only public company facts are returned - never projects, tasks, clients, employees, documents or settings.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/public/stats` | registered / active companies, people, industries, `byIndustry`, `recentlyJoined`, `trending` |
| GET | `/api/public/companies` | query: `search` (smart: "MERN Stack companies in Indore"), `industry`, `location`, `size`, `workMode`, `technology`, `service`, `hiring=true`, `foundedFrom`, `foundedTo`, `sort`, `page`, `limit` |
| GET | `/api/public/companies/:slug` | full profile (basic details, services, technologies, culture, values, benefits, leadership, milestones, careers/social links). Increments the profile's view counter (powers "Trending") |
| GET | `/api/public/announcements` | announcements that company admins marked as public |

Company admins edit their profile with `PUT /api/company` (CEO, founded year, tagline, services, technologies, culture, values, benefits, leadership, milestones, HQ, work mode, careers/LinkedIn URL, hiring, `isListed`).
Directory also contains **reference profiles** (Infosys, TCS, Wipro, Capgemini, Accenture): public information only, no workspace behind them.

## Employee onboarding and departments
| Method | Path | Roles |
|---|---|---|
| GET | `/api/users/:id/onboarding` | admin, reporting manager, the employee themself |
| POST | `/api/users/:id/onboarding/start` | admin |
| PATCH | `/api/users/:id/onboarding/:index` `{done}` | admin, reporting manager |
| POST | `/api/departments/defaults` | admin - adds Development, Frontend, Backend, Quality Assurance, UI/UX Design, Human Resources, Marketing, Sales, Finance if missing |
| GET | `/api/dashboard/details/:kind?filter=` | kinds: employees, projects, tasks, meetings, present, approvals |

## Reviews, verification, help desk, plans, task files
| Method | Path | Notes |
|---|---|---|
| GET | `/api/public/companies/:slug/reviews` | public; average, star breakdown, latest reviews (first name + author's company only) |
| GET/PUT/DELETE | `/api/reviews/:slug[/mine]` | any signed-in user except super admin; not your own company; one review per user |
| PUT | `/api/super/companies/:id` `{verified}` | super admin verifies a company |
| GET/PUT | `/api/super/reviews[/:id]` `{hidden}` | super admin moderation |
| CRUD | `/api/tickets` | help desk. Employees: own tickets; admin/manager triage; admin assigns; resolution note needed to resolve |
| GET/POST | `/api/company/plan` | plan, limits and usage; admin switches plan (billing simulated). Adding employees beyond the plan limit returns HTTP 402 |
| POST | `/api/documents` with `task` | attach a file to a task; list with `GET /api/documents?task=<id>` |

## Sign in with company + position
`POST /api/auth/login` body `{ email, password, company?, role? }`. `company` (slug) and `role` (`employee|manager|admin`) are optional; when sent they are checked **after** the password, and a mismatch returns 403 with a clear message.
`GET /api/public/workspaces?search=` - public company picker list (name, slug, industry, location, brandColor).

## Connecting on any network (Wi-Fi or mobile data)
Some networks block the DNS `SRV` lookup that `mongodb+srv://` needs (`querySrv ECONNREFUSED`). The server then automatically resolves the cluster through DNS-over-HTTPS (Cloudflare/Google) and connects with a standard `mongodb://` URI. Optionally set `DNS_SERVERS=8.8.8.8,1.1.1.1` in `.env`.
