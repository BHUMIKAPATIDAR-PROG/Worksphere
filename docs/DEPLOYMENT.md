# WorkSphere ko LIVE karna (Vercel + Render + MongoDB Atlas) - 100% free

**Kyun 3 alag jagah?** Vercel sirf frontend (React) ke liye best hai, par woh *serverless* hai - waha Socket.IO (real-time chat) chal nahi sakta. Isliye:

| Part | Kahan | Kyun |
|---|---|---|
| Frontend (React) | **Vercel** | fast, free, auto-deploy from GitHub |
| Backend (Express + Socket.IO) | **Render** (Web Service) | always-on server, WebSockets chalte hain |
| Database + uploaded files | **MongoDB Atlas** | free 512 MB. Files bhi isi DB (GridFS) me save hoti hain, isliye redeploy par delete nahi hoti |

Code me kuch change nahi karna padta - sirf environment variables (settings) set karne hain.

---
## Step 0 - Pehle local par check karo (5 min)
```bash
npm run install:all
cd server && cp .env.example .env        # MONGO_URI local mongo ya Atlas ka link
npm test                                  # sab tests pass hone chahiye (pehli baar MongoDB binary download hoti hai)
npm run dev                               # terminal 1  -> http://localhost:5000/api/health
cd ../client && npm run dev               # terminal 2  -> http://localhost:5173
```
Login page par demo company + role choose karke "Enter" dabao.

## Step 1 - GitHub par code daalo
```bash
git init && git add . && git commit -m "WorkSphere" 
# GitHub par naya repo banao, phir:
git remote add origin https://github.com/<you>/worksphere.git && git push -u origin main
```
(`.env` file kabhi push mat karna - `.gitignore` already bachata hai.)

## Step 2 - MongoDB Atlas (database)
1. https://cloud.mongodb.com -> sign up -> **Create** -> **M0 (Free)** -> region Mumbai.
2. **Database Access** -> Add user (username + strong password likho).
3. **Network Access** -> Add IP Address -> **Allow access from anywhere (0.0.0.0/0)** (Render free plan ka fixed IP nahi hota).
4. **Connect -> Drivers** -> connection string copy karo aur database ka naam jod do:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/worksphere?retryWrites=true&w=majority`
   (password me `@ : /` jaise special characters ho to URL-encode karo.)

## Step 3 - Render (backend)
1. https://render.com -> **New +** -> **Blueprint** -> apna GitHub repo select karo (`render.yaml` automatically padh leta hai).
   *Ya manually:* New Web Service -> Root Directory `server` -> Build `npm install --omit=dev` -> Start `npm start`.
2. Environment variables bharo:

| Key | Value |
|---|---|
| `MONGO_URI` | Atlas wala link (Step 2) |
| `JWT_SECRET` | Render khud generate karta hai (blueprint). Manually: 48+ random characters |
| `CLIENT_URL` | abhi `http://localhost:5173` rehne do - Step 4 ke baad Vercel ka URL daalenge |
| `NODE_ENV` | `production` |
| `AUTO_SEED` | `true` (pehli start par 3 demo companies + 70 employees apne aap ban jaate hain) |
| `DEMO_MODE` | `true` (resume/interview ke liye demo login chalu) |

3. Deploy hone do. Logs me dikhna chahiye: `MongoDB connected`, `Demo data seeded`, `API running`.
4. Test: `https://<your-service>.onrender.com/api/health` -> `{"status":"ok"}`.

## Step 4 - Vercel (frontend)
1. https://vercel.com -> **Add New -> Project** -> same GitHub repo.
2. **Root Directory = `client`** (zaroori!). Framework Vite auto-detect hoga.
3. Environment variable: `VITE_API_URL` = `https://<your-service>.onrender.com` (aakhir me `/` ya `/api` mat lagao).
4. Deploy. Tumhe milega `https://worksphere-xxx.vercel.app`.

## Step 5 - Dono ko jodo
Render -> Environment -> `CLIENT_URL` = `https://worksphere-xxx.vercel.app` (multiple ho to comma se: `https://a.vercel.app,https://yourdomain.com`) -> Save (auto redeploy).

## Step 6 - Live check-list
- [ ] Vercel URL kholo -> login page par 3 demo companies dikh rahi hain
- [ ] Admin / Manager / Employee teeno se "Enter" -> alag dashboards
- [ ] Do browser windows me alag users se Team chat me message bhejo -> turant dikhe (Socket.IO)
- [ ] Task board me card drag karo, refresh karke dekho - save hua
- [ ] Document upload -> download (redeploy ke baad bhi rahega)
- [ ] "Register your company" se naya workspace banao - demo data nahi dikhna chahiye (data isolation)

## Production ke liye zaroori baatein
- **Render free plan 15 min inactivity ke baad so jata hai.** Pehli request me 30-60 sec lag sakte hain. Interview se 5 min pehle site khol lo, ya https://uptimerobot.com par free monitor lagao jo har 5 min `/api/health` hit kare.
- Real customers ho to `DEMO_MODE=false` karo (one-click demo login band ho jayega) aur `AUTO_SEED=false`.
- Atlas me backup/alerts on rakho. `JWT_SECRET` kabhi change mat karo (sab log logout ho jayenge).
- Custom domain: Vercel -> Domains me add karo, phir `CLIENT_URL` me woh domain bhi jodo.
- Forgot-password abhi email nahi bhejta (server par email provider set nahi). Production me Nodemailer + Gmail/Resend jodo (guide me steps hain).

## Agar kuch galat ho (Troubleshooting)
| Problem | Wajah / Solution |
|---|---|
| Login page par "Cannot reach the server" | Vercel me `VITE_API_URL` nahi diya ya galat hai. Sahi karke **Redeploy** karo (Vite variables build time par bante hain) |
| Browser console me CORS error | Render ka `CLIENT_URL` Vercel URL se match nahi karta (https, trailing `/` nahi) |
| Chat "Connecting…" par atka | Backend Render par hona chahiye (Vercel par nahi). `VITE_API_URL` check karo |
| Render logs: `MongooseServerSelectionError` | Atlas Network Access me 0.0.0.0/0 nahi hai ya password galat/encoded nahi |
| Render logs: `JWT_SECRET must be set` | Environment me `JWT_SECRET` daalo |
| Demo companies nahi dikh rahi | `AUTO_SEED=true` karke redeploy, ya Render shell me `npm run seed` |
| Demo data kharab ho gaya | Demo admin -> Settings -> Demo tools -> **Reset demo data** |
| Pehla page bahut der se khula | Render sleep se jaag raha tha - normal hai |

## Alternative: ek hi server par sab (Docker / VPS)
`docker compose up --build` -> http://localhost:5000 (React app + API + MongoDB ek saath). Railway/Fly.io par bhi same `Dockerfile` chalta hai (sirf `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` set karo; `VITE_API_URL` ki zarurat nahi).
