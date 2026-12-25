import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context';
import { Badge, Card, ErrorBox, PageHeader, ProgressBar, Spinner, UserCell, useFetch } from '../components/ui';
import ResourcePage from '../components/ResourcePage';
import { USERS, opts } from '../options';
import { fmtDate, idOf } from '../utils';

const months = () => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - i, 1); return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }; });
const Stars = ({ n }) => <span className="rating" aria-label={`${n} out of 5`}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
const pct = (v) => (v === null || v === undefined ? <span className="muted">-</span> : `${v}%`);

function Scorecard() {
  const [month, setMonth] = useState(months()[0].value);
  const { data, loading, error, reload } = useFetch(() => api.get(`/analytics/performance?month=${month}`), [month]);
  return (
    <Card title="Monthly performance scorecard" action={<select className="input input-sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">{months().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>}>
      <p className="muted small" style={{ marginBottom: 12 }}>Score = 50% task completion + 30% on-time delivery + 20% manager rating. Calculated from real task and feedback records for tasks due in the selected month.</p>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <div className="table-wrap"><table className="table"><thead><tr><th>Employee</th><th>Tasks due</th><th>Completed</th><th>Completion</th><th>On-time</th><th>Rating</th><th>Goals avg</th><th>Score</th></tr></thead>
          <tbody>{data.rows.map((r) => (<tr key={r.user._id}><td><UserCell user={r.user} /></td><td>{r.assigned}</td><td>{r.completed}</td><td>{pct(r.completionRate)}</td><td>{pct(r.onTimeRate)}</td><td>{r.rating ? <><Stars n={Math.round(r.rating)} /> <span className="muted small">{r.rating}</span></> : '-'}</td><td>{pct(r.goalsAvg)}</td><td style={{ minWidth: 140 }}>{r.score === null ? <span className="muted">No data</span> : <ProgressBar value={r.score} tone={r.score >= 75 ? 'ok' : ''} />}</td></tr>))}</tbody></table></div>
      )}
    </Card>
  );
}

export default function Performance() {
  const { user } = useAuth();
  const staff = user.role === 'admin' || user.role === 'manager';
  const [tab, setTab] = useState('score');
  const goals = {
    embedded: true, endpoint: '/goals', singular: 'Goal', createLabel: 'New goal', noSearch: false, searchPlaceholder: 'Search goals…', emptyIcon: 'award', emptyTitle: 'No goals yet', canCreate: () => true,
    canEdit: (u, r) => staff || idOf(r.user) === u._id, canDelete: (u, r) => staff || idOf(r.user) === u._id,
    filters: [{ key: 'status', label: 'Status', options: opts(['Not Started', 'In Progress', 'Achieved']) }, ...(staff ? [{ key: 'user', label: 'Employee', optionsFrom: USERS }] : [])],
    columns: [{ label: 'Employee', render: (r) => <UserCell user={r.user} /> }, { label: 'Goal', render: (r) => <div><div className="strong">{r.title}</div><div className="muted small clamp">{r.description}</div></div> }, { label: 'Progress', render: (r) => <ProgressBar value={r.progress} /> }, { label: 'Due', render: (r) => fmtDate(r.dueDate) }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }],
    fields: [
      ...(staff ? [{ name: 'user', label: 'Employee', type: 'select', optionsFrom: USERS, createOnly: true, emptyLabel: '— Myself —' }] : []),
      { name: 'title', label: 'Goal', required: true, full: true }, { name: 'progress', label: 'Progress (%)', type: 'number', min: 0, max: 100, default: 0 }, { name: 'dueDate', label: 'Due date', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', default: 'Not Started', options: opts(['Not Started', 'In Progress', 'Achieved']), editOnly: true }, { name: 'description', label: 'Description', type: 'textarea' },
    ],
  };
  const feedback = {
    embedded: true, endpoint: '/feedback', singular: 'Feedback', createLabel: 'Give feedback', searchPlaceholder: 'Search feedback…', emptyIcon: 'award', emptyTitle: 'No feedback yet',
    canCreate: (u) => staff, canEdit: (u, r) => u.role === 'admin' || idOf(r.givenBy) === u._id, canDelete: (u, r) => u.role === 'admin' || idOf(r.givenBy) === u._id,
    filters: [{ key: 'month', label: 'Month', options: months() }, ...(staff ? [{ key: 'user', label: 'Employee', optionsFrom: USERS }] : [])],
    columns: [{ label: 'Employee', render: (r) => <UserCell user={r.user} /> }, { label: 'Month', key: 'month' }, { label: 'Rating', render: (r) => <Stars n={r.rating} /> }, { label: 'Feedback', render: (r) => <span className="clamp" style={{ display: 'inline-block' }} title={r.comment}>{r.comment || '-'}</span> }, { label: 'Given by', render: (r) => r.givenBy?.name }],
    fields: [
      { name: 'user', label: 'Employee', type: 'select', required: true, optionsFrom: USERS, createOnly: true }, { name: 'month', label: 'Month', type: 'month', required: true, createOnly: true, default: () => months()[0].value },
      { name: 'rating', label: 'Rating', type: 'select', required: true, default: 4, options: opts([[5, '5 - Outstanding'], [4, '4 - Exceeds expectations'], [3, '3 - Meets expectations'], [2, '2 - Needs improvement'], [1, '1 - Unsatisfactory']]) },
      { name: 'comment', label: 'Comment', type: 'textarea' },
    ],
    toPayload: (p) => ({ ...p, rating: Number(p.rating) }),
  };
  return (
    <div className="page">
      <PageHeader title="Performance" subtitle={staff ? 'Scorecards, goals and feedback for your team' : 'Your scorecard, goals and manager feedback'} />
      <div className="tabs">{[['score', 'Scorecard'], ['goals', 'Goals'], ['feedback', 'Manager feedback']].map(([k, l]) => <button key={k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'score' && <Scorecard />}
      {tab === 'goals' && <ResourcePage config={goals} />}
      {tab === 'feedback' && <ResourcePage config={feedback} />}
    </div>
  );
}
