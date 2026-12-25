const { Task, Meeting, Notification } = require('../models');
const { notify } = require('./notify');

/** Reminders for tasks due in the next 24h and meetings starting in the next 30 min. Safe to run repeatedly (de-duplicated). */
async function runReminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 3600 * 1000);
  const tasks = await Task.find({ status: { $ne: 'completed' }, assignee: { $ne: null }, dueDate: { $gte: now, $lte: soon } }).lean();
  for (const t of tasks) {
    const link = `/projects/${t.project}?task=${t._id}`;
    if (await Notification.exists({ user: t.assignee, type: 'deadline', link })) continue;
    await notify(t.companyId, [t.assignee], { title: 'Deadline approaching', message: `"${t.title}" is due within 24 hours`, type: 'deadline', link }, null, !!t.isDemo);
  }
  const meetings = await Meeting.find({ start: { $gte: now, $lte: new Date(now.getTime() + 30 * 60000) } }).lean();
  for (const m of meetings) {
    const link = `/meetings?m=${m._id}`;
    const people = [m.organizer, ...m.participants].filter(Boolean);
    const fresh = [];
    for (const p of people) if (!(await Notification.exists({ user: p, type: 'meeting-reminder', link }))) fresh.push(p);
    await notify(m.companyId, fresh, { title: 'Meeting starting soon', message: `"${m.title}" starts at ${new Date(m.start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`, type: 'meeting-reminder', link }, null, !!m.isDemo);
  }
}
function startScheduler() {
  const run = () => runReminders().catch((e) => console.error('reminder job failed', e.message));
  setTimeout(run, 10000);
  return setInterval(run, 5 * 60 * 1000);
}
module.exports = { startScheduler, runReminders };
