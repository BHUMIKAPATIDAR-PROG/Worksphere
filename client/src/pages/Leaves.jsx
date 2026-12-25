import { useEffect, useState } from 'react';
import { api } from '../api';
import ResourcePage from '../components/ResourcePage';
import { Badge, UserCell } from '../components/ui';
import { fmtDate } from '../utils';
import { USERS, opts } from '../options';

function Balance({ refreshKey }) {
  const [b, setB] = useState(null);
  useEffect(() => { api.get('/leaves/balance').then(setB).catch(() => setB(null)); }, [refreshKey]);
  if (!b) return null;
  return (
    <div className="grid grid-3" style={{ marginBottom: 18 }}>
      {Object.entries(b).map(([type, v]) => (
        <div key={type} className="stat"><div className={`stat-icon tone-${type === 'Casual' ? 'indigo' : type === 'Sick' ? 'red' : 'green'}`}><span style={{ fontWeight: 800 }}>{type[0]}</span></div>
          <div><div className="stat-value">{v.remaining}<span className="muted" style={{ fontSize: 14 }}> / {v.total} days</span></div><div className="stat-label">{type} leave remaining</div><div className="stat-hint">{v.used} used · {v.pending} pending approval</div></div></div>
      ))}
    </div>
  );
}

export default function Leaves() {
  const [k, setK] = useState(0);
  const bump = () => setK((n) => n + 1);
  const review = (status) => async ({ row, reload, ui }) => {
    let note = '';
    if (status === 'Rejected') { note = await ui.prompt('Reason for rejection', { placeholder: 'Tell the employee why…', required: true, okLabel: 'Reject' }); if (!note) return; }
    else if (!(await ui.confirm(`Approve ${row.days} day(s) of ${row.type} leave for ${row.user?.name}?`, { okLabel: 'Approve' }))) return;
    await api.put(`/leaves/${row._id}/review`, { status, note });
    ui.toast.success(`Leave ${status.toLowerCase()}`); reload(); bump();
  };
  const reviewer = (u, r) => (u.role === 'admin' || u.role === 'manager') && r.status === 'Pending' && (r.user?._id !== u._id || u.role === 'admin');
  return (
    <ResourcePage config={{
      title: 'Leave management', subtitle: 'Apply for leave, track balances and approve requests', endpoint: '/leaves', singular: 'Leave request', createLabel: 'Apply for leave', emptyIcon: 'calendar',
      emptyTitle: 'No leave requests', searchPlaceholder: 'Search reason…', exportType: 'leaves', top: <Balance refreshKey={k} />,
      canCreate: () => true,
      afterSave: bump,
      filters: [{ key: 'status', label: 'Status', options: opts(['Pending', 'Approved', 'Rejected', 'Cancelled']) }, { key: 'type', label: 'Type', options: opts(['Casual', 'Sick', 'Earned']) }, { key: 'user', label: 'Employee', optionsFrom: USERS }],
      columns: [
        { label: 'Employee', render: (r) => <UserCell user={r.user} /> }, { label: 'Type', render: (r) => <span className="strong">{r.type}</span> },
        { label: 'Dates', render: (r) => `${fmtDate(r.from)} → ${fmtDate(r.to)}` }, { label: 'Days', key: 'days' },
        { label: 'Reason', render: (r) => <span className="clamp" style={{ display: 'inline-block' }} title={r.reason}>{r.reason}</span> },
        { label: 'Status', render: (r) => <div><Badge>{r.status}</Badge>{r.reviewedBy && <div className="muted small">by {r.reviewedBy.name}</div>}{r.reviewNote && <div className="muted small clamp" title={r.reviewNote}>“{r.reviewNote}”</div>}</div> },
      ],
      fields: [
        { name: 'type', label: 'Leave type', type: 'select', required: true, default: 'Casual', options: opts(['Casual', 'Sick', 'Earned']) },
        { name: 'from', label: 'From', type: 'date', required: true, default: () => new Date().toLocaleDateString('sv-SE') },
        { name: 'to', label: 'To', type: 'date', required: true, default: () => new Date().toLocaleDateString('sv-SE') },
        { name: 'reason', label: 'Reason', type: 'textarea', required: true, help: 'Weekends are not counted. Your balance is checked automatically.' },
      ],
      rowActions: [
        { label: 'Approve', kind: 'btn-outline-success', show: reviewer, onClick: review('Approved') },
        { label: 'Reject', kind: 'btn-outline-danger', show: reviewer, onClick: review('Rejected') },
        { label: 'Cancel', show: (u, r) => r.user?._id === u._id && r.status === 'Pending', onClick: async ({ row, reload, ui }) => { if (!(await ui.confirm('Cancel this leave request?', { okLabel: 'Cancel request' }))) return; await api.put(`/leaves/${row._id}/cancel`, {}); ui.toast.success('Leave cancelled'); reload(); bump(); } },
      ],
    }} />
  );
}
