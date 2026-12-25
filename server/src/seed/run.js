process.env.TZ = process.env.TZ || 'Asia/Kolkata';
require('dotenv').config();
if (process.env.DNS_SERVERS) require('dns').setServers(process.env.DNS_SERVERS.split(',').map((x) => x.trim()).filter(Boolean));
const mongoose = require('mongoose');
const { connectWithFallback } = require('../utils/mongoUri');
const { seedDemo, resetDemo, DEMO_PASSWORD } = require('./index');
const { COMPANIES } = require('./data');

(async () => {
  await connectWithFallback(mongoose, process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/worksphere');
  const reset = process.argv.includes('--reset');
  const r = reset ? await resetDemo() : await seedDemo();
  if (r.seeded === false) console.log('Demo data already exists - nothing to do (use "npm run seed:reset" to rebuild it).');
  else console.log('✅ Demo data ready:', r.counts);
  console.log(`\nDemo login password for every account: ${DEMO_PASSWORD}\n`);
  COMPANIES.forEach((c) => console.log(`${c.name.padEnd(26)} admin@${c.domain} | manager@${c.domain} | employee@${c.domain}`));
  console.log('Super admin                superadmin@worksphere.demo');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
