export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-');
export const fmtDateTime = (d) => (d ? `${fmtDate(d)}, ${fmtTime(d)}` : '-');
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fileSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(d);
};
export const toDateInput = (d) => { if (!d) return ''; const x = new Date(d); const p = (n) => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
export const toDateTimeInput = (d) => { if (!d) return ''; const x = new Date(d); const p = (n) => String(n).padStart(2, '0'); return `${toDateInput(x)}T${p(x.getHours())}:${p(x.getMinutes())}`; };
export const isOverdue = (t) => t.dueDate && t.status !== 'completed' && new Date(t.dueDate) < new Date();
export const TASK_STATUS = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', completed: 'Completed' };
export const idOf = (v) => (v && typeof v === 'object' ? v._id : v);
const TONES = {
  Completed: 'success', completed: 'success', Approved: 'success', Present: 'success', active: 'success', Achieved: 'success', Done: 'success',
  'In Progress': 'info', in_progress: 'info', Submitted: 'info', Pending: 'warn', Planning: 'neutral', todo: 'neutral', Review: 'purple', review: 'purple',
  Late: 'warn', 'Half-day': 'warn', 'On Hold': 'warn', Medium: 'info', High: 'warn', Critical: 'danger', Low: 'neutral', Rejected: 'danger', Absent: 'danger',
  inactive: 'danger', suspended: 'danger', Cancelled: 'neutral', 'On Leave': 'purple', admin: 'purple', manager: 'info', employee: 'neutral', superadmin: 'danger',
  Holiday: 'success', Policy: 'purple', Notice: 'info', 'New Joiner': 'warn', Event: 'purple', Enterprise: 'purple', Pro: 'info', Free: 'neutral',
};
export const tone = (s) => TONES[s] || 'neutral';
export const CHART_COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#db2777', '#7c3aed', '#dc2626', '#0d9488'];
