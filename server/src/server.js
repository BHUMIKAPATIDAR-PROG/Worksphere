process.env.TZ = process.env.TZ || 'Asia/Kolkata';
require('dotenv').config();
// Some networks/routers cannot resolve MongoDB Atlas "mongodb+srv" (SRV) records (error: querySrv ECONNREFUSED).
// Set DNS_SERVERS=8.8.8.8,1.1.1.1 in .env to make Node use public DNS for the lookup.
if (process.env.DNS_SERVERS) require('dns').setServers(process.env.DNS_SERVERS.split(',').map((x) => x.trim()).filter(Boolean));
const http = require('http');
const mongoose = require('mongoose');
const { createApp, allowedOrigins } = require('./app');
const { initSocket } = require('./socket');
const { startScheduler } = require('./utils/scheduler');
const { connectWithFallback } = require('./utils/mongoUri');

async function main() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/worksphere';
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
    console.warn('⚠️  JWT_SECRET is not set - using an insecure development secret. Set it in .env!');
  }
  await connectWithFallback(mongoose, uri);
  console.log('✅ MongoDB connected');

  // First run: automatically load the fictional demo companies (never duplicates - safe on every start)
  if (process.env.AUTO_SEED !== 'false') {
    const { seedDemo } = require('./seed');
    const r = await seedDemo();
    console.log(r.seeded ? `🌱 Demo data seeded: ${JSON.stringify(r.counts)}` : '🌱 Demo data already present - skipped');
  }

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server, allowedOrigins());
  startScheduler();
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`🚀 WorkSphere API running on http://localhost:${port}`));
}
main().catch((e) => { console.error('Failed to start:', e); process.exit(1); });
