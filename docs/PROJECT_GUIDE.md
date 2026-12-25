# WorkSphere - Poora Project Simple Words Me (Hinglish)

## 1. Ye project hai kya?
WorkSphere ek **SaaS** hai (jaise Zoho / Keka / Jira ka mix). Ek hi website par **kai companies** apna kaam chalati hain. Har company ko apna private "office" milta hai: employees, projects, tasks, attendance, leave, chat, documents, sab kuch. **Company A ka data Company B kabhi nahi dekh sakti** - ise *multi-tenancy* kehte hain. Ye is project ki sabse badi taakat hai.

## 2. Tech ka kaam (kaun kya karta hai)
| Tech | Kaam | Real-life example |
|---|---|---|
| React (client/) | Jo screen tum dekhte ho: buttons, tables, charts | Restaurant ka hall |
| Express + Node (server/) | Rules aur logic: "kaun kya kar sakta hai" | Manager |
| MongoDB | Saara data store | Godown / register |
| Mongoose | MongoDB ko structure (schema) deta hai | Register ke columns |
| JWT | Login ke baad ka digital pass | Entry wristband |
| bcrypt | Password ko scramble karke save karta hai (kisi ko asli password nahi dikhta) | Locker |
| Socket.IO | Live chat/notification bina refresh ke | Phone call (HTTP = letter) |
| GridFS | Uploaded files MongoDB me save | Almari ke andar file |
| Recharts | Graphs | |
| Jest + Supertest | Automatic tests | Quality checker |

## 3. Ek request ka safar (kab kya hota hai)
Maan lo manager "Create Task" dabata hai:
1. React form ka data `POST /api/tasks` par bhejta hai, saath me JWT token.
2. Server `protect` middleware: token verify -> database se user nikaalta hai -> check karta hai company active hai.
3. `req.companyId` **database wale user se** set hota hai (browser se nahi - isliye koi fake nahi kar sakta).
4. Role check (employee task nahi bana sakta).
5. `crud.js` sirf allowed fields rakhta hai, project/assignee us company ke hain ya nahi verify karta hai, phir `companyId` zabardasti laga ke save karta hai.
6. Activity log likhta hai, assignee ko notification banata hai aur Socket.IO se turant bhejta hai.
7. JSON wapas -> React board update + toast.

## 4. Multi-tenancy (data isolation) kaise
- Har document (user, task, project...) me `companyId` hota hai.
- Har query me `{ companyId: req.companyId }` jodta hai - ek jagah (`utils/crud.js`) me, isliye bhoolne ka chance nahi.
- Agar koi dusri company ki project id bhej de to server "not found" bolta hai.
- Chat rooms, global search, CSV export, file download - sab me yehi check.
- Tests (`tests/api.test.js`) isi ko prove karte hain.

## 5. Roles
| Role | Kya kar sakta hai |
|---|---|
| Super Admin | Poore platform ki companies dekhna, suspend/activate (company ka andar ka data nahi) |
| Company Admin | Apni company ka sab kuch: employees, departments, clients, approvals, reports |
| Project Manager | Apne projects/team, tasks assign, leave/timesheet/expense approve, performance rating |
| Employee | Apne tasks, attendance, leave apply, timesheet, expense, chat |
UI me menu role ke hisaab se badalta hai, **par asli security backend me hai** (UI chhupane se koi secure nahi hota).

## 6. Har module kaise kaam karta hai
- **Company directory (Discovery)**: Login page par live count (kitni companies), aur `/companies` par koi bhi company search karo - CEO, founded year, location, work culture, values, benefits, leadership, technologies, hiring status. Ye sab *public* info hai; project/employee data kabhi nahi dikhta. Company admin Settings -> Company me apni profile bharta hai, aur chahe to `Show in directory` band kar sakta hai. Infosys/TCS/Wipro/Capgemini/Accenture sirf *public reference profiles* hain (unka WorkSphere workspace nahi).
- **Onboarding**: naya employee add karte hi 6-step checklist ban jaati hai; admin/reporting manager tick karte hain.
- **Login / Register**: Demo login (company + role chuno) ya apni company register karo (naya workspace + admin ban jata hai). Forgot/Reset password token se.
- **Dashboard**: Role ke hisaab se alag. Har number card clickable hai - *Total employees* par click karo to employee + department + mobile no. + email ki list khulti hai; *Active projects* par click karo to har project ka topic, technology, work (modules), client, manager, deadline aur progress dikhta hai. Isi tarah tasks, meetings, present today, approvals ki bhi detail list. Saare numbers DB se count/aggregate hote hain (hardcode nahi).
- **Employees & Departments**: directory, search/filter, employee ID, skills, joining date, role/department change (admin).
- **Clients & Projects**: project ka progress = uske tasks me se kitne complete. Members, budget, deadline, comments.
- **Kanban Task Board**: card drag karo to status badalta hai (Todo -> In Progress -> Review -> Done) aur database me save hota hai. Employee task ko Review me bhejta hai, manager approve karke complete karta hai.
- **Attendance**: Check-in/out. Late (shift ke baad) ya half-day ka status khud calculate hota hai. Calendar aur monthly summary.
- **Leaves**: Balance (casual/sick/earned) check, dates overlap na ho, manager/admin approve ya reject -> employee ko notification.
- **Meetings**: schedule, attendees, reminder (scheduler har 5 min check karta hai).
- **Chat**: Company-wide, project room, aur direct message. Server har room ka access check karta hai. Online dot aur typing indicator.
- **Announcements, Documents**: documents upload (10 MB, allowed types), visibility (company/project/private) ke hisaab se download.
- **Performance**: score = 50% task completion + 30% on-time delivery + 20% manager rating. Goals aur feedback alag.
- **Timesheets & Expenses**: employee bhejta hai, approver approve/reject, total report me jud jata hai.
- **Analytics & Reports**: charts + CSV export.
- **Activity log**: kisne kab kya kiya (audit trail).
- **Global search**: ek box se employees, projects, tasks, clients - sirf apni company me.

## 7. Seeding aur demo reset
- Server pehli baar start hone par (`AUTO_SEED=true`) 3 companies, 70 employees, 21 projects, ~167 tasks, attendance, leaves etc. bana deta hai. Data fixed seed se banta hai, to har baar same realistic data.
- Dobara chalao to duplicate nahi banta (Company document sabse **last** me save hota hai, isliye company mili matlab seed poora hua).
- `npm run seed:reset` ya Settings -> Reset demo: sirf `isDemo:true` data hata kar naya bana deta hai. Real registered companies safe.

## 8. Security jo lagi hai
bcrypt passwords, JWT, role checks, tenant checks, helmet headers, CORS sirf tumhare frontend ke liye, rate limiting (login brute-force roke), input whitelist (mass-assignment se bachaav), file type/size limit, suspended company ke users block, production me JWT_SECRET zaroori.

## 9. Interview Q&A (taiyaari)
1. **Multi-tenancy kaise kiya?** Shared database, `companyId` har document par; token se nahi balki DB user se companyId; ek central CRUD factory jo har query scope karti hai; tests se verify.
2. **Frontend se companyId bhej ke hack kar sakte?** Nahi, body ka companyId ignore hota hai.
3. **Socket.IO secure kaise?** Connect par JWT verify, rooms server decide karta hai, DM/project room join se pehle permission check.
4. **Files Render par kyun GridFS?** Render ki disk ephemeral hai; redeploy par files udd jaati; GridFS me DB ke saath rehti hain.
5. **Vercel par backend kyun nahi?** Serverless me persistent WebSocket nahi hota; isliye Render.
6. **Performance score kaise?** Formula upar; aggregation pipeline se.
7. **Scale kaise karoge?** Redis adapter Socket.IO ke liye, indexes (companyId + fields), pagination (already), caching, queue (BullMQ) emails ke liye.
8. **Testing?** Jest + Supertest, in-memory MongoDB; isolation, RBAC, workflows cover.
9. **Sabse mushkil kya tha?** Tenant-safe generic CRUD + reference validation + approval workflows ek hi code se reuse karna.

## 10. Resume bullets (copy karke apne hisaab se badlo)
- Built **WorkSphere**, a multi-tenant SaaS (MongoDB, Express, React, Node, Socket.IO) serving independent company workspaces with strict backend tenant isolation and 4-level RBAC.
- Designed a reusable tenant-scoped CRUD layer and approval-workflow engine powering leaves, timesheets and expenses across 18 data models.
- Implemented real-time chat, presence and notifications with JWT-authenticated Socket.IO rooms; Kanban drag-and-drop task management; computed performance and analytics via MongoDB aggregation.
- Wrote Jest/Supertest suite covering authentication, tenant isolation and workflow rules; deployed frontend on Vercel, API on Render, data and file storage (GridFS) on MongoDB Atlas.

**Interview me demo kaise dikhao (3 min):** (1) TechNova admin login -> dashboard. (2) Do windows: manager aur employee, chat + task assign notification live. (3) Task board drag. (4) Naye browser me PixelCraft login -> alag data. (5) Register new company -> khali workspace.

## 11. Aur kya add kar sakte ho (strong banane ke liye) - kaise
| Feature | Kaise add karo |
|---|---|
| **Email (welcome, reset, leave status)** | `npm i nodemailer` (ya Resend). `server/src/utils/mailer.js` banao; `routes/auth.js` forgot-password me `sendMail()` call, `utils/notify.js` me leave approve par. SMTP details `.env` me. |
| **PDF/Excel reports** | `pdfkit` ya `exceljs`; `routes/export.js` me naya `?format=pdf|xlsx`. |
| **2FA / Google login** | `speakeasy` + QR (2FA), ya `passport-google-oauth20`; User model me `twoFactorSecret`. |
| **Payments / Plans (Stripe)** | Company model me `plan`; Stripe Checkout + webhook route; plan limit middleware (jaise free me 10 users). |
| **Task dependencies + Gantt** | Task me `dependsOn: [ObjectId]`; frontend par timeline view (simple CSS grid). |
| **@mentions in chat/comments** | Message save karte time regex `@name`, match user ko `notify()`. |
| **PWA / mobile install** | `vite-plugin-pwa` add karo. |
| **Swagger API docs** | `swagger-ui-express` + openapi json (docs/API.md se). |
| **CI/CD** | `.github/workflows/test.yml`: `npm ci` + `npm test` har push par. |
| **Redis adapter (scale)** | `@socket.io/redis-adapter` + Upstash Redis. |
| **Monitoring** | Sentry (frontend+backend), UptimeRobot. |
| **Subdomain per company** | `technova.worksphere.com`: wildcard DNS + login par subdomain se company detect. |
| **AI feature (resume booster)** | Anthropic API se "project status summary" ya "task description generator" - ek route + button. |
| **Payroll / payslip** | Salary model + monthly generate + PDF. |
| **Audit export, soft delete, i18n, dark/light pehle se hai** | -- |

## 12. Imaandari se limitations
- Email abhi nahi bhejta (provider set nahi).
- Reports sirf CSV.
- Is development environment me real MongoDB nahi tha, isliye **tests/seed pehle apne machine par ek baar chalao** (`npm test`, `npm run seed`) - README me steps hain. Agar koi chhota bug mile to error text bhej do, turant theek ho jayega.
