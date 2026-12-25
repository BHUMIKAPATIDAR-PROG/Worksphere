import { useState } from 'react';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Badge, Card, ErrorBox, Icon, Modal, PageHeader, Spinner, UserCell, useFetch } from '../components/ui';
import CheckInCard from '../components/CheckInCard';
import ResourcePage, { useOptions } from '../components/ResourcePage';
import { USERS, opts } from '../options';
import { fmtDate, fmtTime } from '../utils';

const monthNow = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const lastMonths = () => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - i, 1); const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return { value: v, label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }; });
const LEGEND = [['Present', 'var(--success)'], ['Late', 'var(--warn)'], ['Half-day', '#f59e0b'], ['Absent', 'var(--danger)'], ['On Leave', 'var(--purple)'], ['Weekend', 'var(--muted)']];
const clsOf = (s) => (s ? `cal-${s === 'On Leave' ? 'On' : s}` : '');

function Calendar({ staff }) {
  const { user } = useAuth();
  const [month, setMonth] = useState(monthNow());
  const [who, setWho] = useState(user._id);
  const users = useOptions(USERS, staff);
  const { data, loading, error, reload } = useFetch(() => api.get(`/attendance/calendar?month=${month}&user=${who}`), [month, who]);
  const first = data ? data.days[0].weekday : 0;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Card title="Monthly attendance calendar" action={<div style={{ display: 'flex', gap: 8 }}>
      {staff && <select className="input input-sm" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Employee"><option value={user._id}>Me</option>{users.filter((u) => u.value !== user._id).map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select>}
      <select className="input input-sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">{lastMonths().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>}>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <div className="cal">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="cal-h">{d}</div>)}
            {Array.from({ length: first }).map((_, i) => <div key={`e${i}`} />)}
            {data.days.map((d) => (
              <div key={d.date} className={`cal-d ${clsOf(d.status)} ${d.date === new Date().toLocaleDateString('sv-SE') ? 'cal-today' : ''}`} title={d.checkIn ? `In ${fmtTime(d.checkIn)} - Out ${d.checkOut ? fmtTime(d.checkOut) : '-'}` : d.status || ''}>
                <b>{d.day}</b>{d.status && d.status !== 'Weekend' && <span className="s">{d.status === 'Half-day' ? 'Half' : d.status === 'On Leave' ? 'Leave' : d.status}</span>}{d.workHours > 0 && <span className="small">{d.workHours}h</span>}
              </div>
            ))}
          </div>
          <div className="legend">{LEGEND.map(([l, c]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>
        </>
      )}
    </Card>
  );
}

function MarkModal({ onClose, onDone }) {
  const ui = useUi();
  const users = useOptions(USERS);
  const [f, setF] = useState({ user: '', date: new Date().toLocaleDateString('sv-SE'), status: 'Present' });
  const [err, setErr] = useState('');
  const save = async () => { setErr(''); try { await api.post('/attendance/mark', f); ui.toast.success('Attendance updated'); onDone(); } catch (e) { setErr(e.message); } };
  return (
    <Modal title="Mark attendance" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
      <div className="form-grid">
        <div className="form-row full"><label>Employee</label><select className="input" value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })}><option value="">Select…</option>{users.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select></div>
        <div className="form-row"><label>Date</label><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        <div className="form-row"><label>Status</label><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{['Present', 'Late', 'Half-day', 'Absent', 'On Leave'].map((s) => <option key={s}>{s}</option>)}</select></div>
        {err && <div className="form-error full">{err}</div>}
      </div>
    </Modal>
  );
}

function Summary() {
  const ui = useUi();
  const [month, setMonth] = useState(monthNow());
  const [mark, setMark] = useState(false);
  const { data, loading, error, reload } = useFetch(() => api.get(`/attendance/summary?month=${month}`), [month]);
  return (
    <Card title="Team attendance summary" action={<div style={{ display: 'flex', gap: 8 }}>
      <select className="input input-sm" value={month} onChange={(e) => setMonth(e.target.value)}>{lastMonths().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
      <button className="btn btn-sm" onClick={() => api.download('/export/attendance', 'worksphere-attendance.csv').catch((e) => ui.toast.error(e.message))}><Icon name="download" size={14} /> Export</button>
      <button className="btn btn-sm btn-primary" onClick={() => setMark(true)}>Mark attendance</button></div>}>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <div className="table-wrap"><table className="table"><thead><tr><th>Employee</th><th>Present</th><th>Late</th><th>Half-day</th><th>Leave</th><th>Absent</th><th>Hours</th></tr></thead>
          <tbody>{data.rows.map((r) => (<tr key={r.user._id}><td><UserCell user={r.user} /></td><td>{r.present}</td><td>{r.late}</td><td>{r.halfDay}</td><td>{r.leave}</td><td style={{ color: r.absent ? 'var(--danger)' : undefined, fontWeight: r.absent ? 700 : 400 }}>{r.absent}</td><td>{r.hours}</td></tr>))}</tbody></table></div>
      )}
      {mark && <MarkModal onClose={() => setMark(false)} onDone={() => { setMark(false); reload(); }} />}
    </Card>
  );
}

export default function Attendance() {
  const { user } = useAuth();
  const staff = user.role === 'admin' || user.role === 'manager';
  const [tab, setTab] = useState('records');
  const [k, setK] = useState(0);
  const records = {
    embedded: true, endpoint: '/attendance', limit: 10, noSearch: true, emptyIcon: 'clock', emptyTitle: 'No attendance records',
    filters: [{ key: 'status', label: 'Status', options: opts(['Present', 'Late', 'Half-day', 'Absent', 'On Leave']) }, { key: 'month', label: 'Month', options: lastMonths() }, ...(staff ? [{ key: 'user', label: 'Employee', optionsFrom: USERS }] : [])],
    columns: [
      { label: 'Date', render: (r) => <span className="strong">{fmtDate(r.date)}</span> }, ...(staff ? [{ label: 'Employee', render: (r) => <UserCell user={r.user} /> }] : []),
      { label: 'Check in', render: (r) => fmtTime(r.checkIn) }, { label: 'Check out', render: (r) => fmtTime(r.checkOut) }, { label: 'Hours', render: (r) => r.workHours || '-' }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    ],
  };
  return (
    <div className="page">
      <PageHeader title="Attendance" subtitle="Check in and out, view your calendar and monitor team attendance" />
      <div className="grid grid-21" style={{ marginBottom: 18 }}><Calendar key={k} staff={staff} /><CheckInCard onChange={() => setK((n) => n + 1)} /></div>
      <div className="tabs">{[['records', 'Records'], ...(staff ? [['summary', 'Team summary']] : [])].map(([key, l]) => <button key={key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{l}</button>)}</div>
      {(tab === 'records' || tab === 'calendar') && <ResourcePage key={k} config={records} />}
      {tab === 'summary' && <Summary />}
    </div>
  );
}
