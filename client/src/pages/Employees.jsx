import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ResourcePage from '../components/ResourcePage';
import { Avatar, Badge, Icon, Modal, ProgressBar, UserCell } from '../components/ui';
import { useUi } from '../context';
import { useAuth } from '../context';
import { api } from '../api';
import { fmtDate } from '../utils';
import { DEPARTMENTS, MANAGERS, opts } from '../options';

function Onboarding({ id }) {
  const ui = useUi();
  const [d, setD] = useState(null);
  const [denied, setDenied] = useState(false);
  useEffect(() => { api.get(`/users/${id}/onboarding`).then(setD).catch(() => setDenied(true)); }, [id]);
  const { user } = useAuth();
  if (denied) return null;
  if (!d) return null;
  const toggle = async (i, done) => { try { setD(await api.patch(`/users/${id}/onboarding/${i}`, { done })); } catch (e) { ui.toast.error(e.message); } };
  const start = async () => { try { setD(await api.post(`/users/${id}/onboarding/start`, {})); } catch (e) { ui.toast.error(e.message); } };
  return (
    <div style={{ marginTop: 18 }}>
      <div className="strong" style={{ marginBottom: 8 }}>Onboarding checklist</div>
      {!d.total ? (user.role === 'admin' ? <button className="btn btn-sm" onClick={start}>Start onboarding</button> : <span className="muted small">No onboarding checklist yet.</span>) : (
        <>
          <ProgressBar value={d.percent} />
          <div className="list" style={{ marginTop: 8 }}>{d.items.map((it, i) => (
            <label key={it.title} className="list-item check" style={{ cursor: d.canEdit ? 'pointer' : 'default' }}>
              <span><input type="checkbox" checked={it.done} disabled={!d.canEdit} onChange={(ev) => toggle(i, ev.target.checked)} /> <span style={it.done ? { textDecoration: 'line-through', color: 'var(--muted)' } : undefined}>{it.title}</span></span>
              {it.doneAt && <span className="muted small">{fmtDate(it.doneAt)}</span>}
            </label>))}</div>
        </>
      )}
    </div>
  );
}

function Profile({ e, onClose }) {
  const { user, online } = useAuth();
  const nav = useNavigate();
  return (
    <Modal title="Employee profile" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Close</button>{e._id !== user._id && <button className="btn btn-primary" onClick={() => nav(`/chat?dm=${e._id}`)}><Icon name="chat" /> Message</button>}</>}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
        <Avatar user={e} size={68} online={online.includes(e._id)} />
        <div><h3 style={{ fontSize: 20 }}>{e.name}</h3><div className="muted">{e.designation}</div><div style={{ marginTop: 6, display: 'flex', gap: 6 }}><Badge>{e.role}</Badge><Badge>{e.status}</Badge></div></div>
      </div>
      <dl className="kv">
        <dt>Employee ID</dt><dd>{e.empId}</dd><dt>Email</dt><dd>{e.email}</dd><dt>Phone</dt><dd>{e.phone || '-'}</dd>
        <dt>Department</dt><dd>{e.department?.name || '-'}</dd><dt>Reports to</dt><dd>{e.reportingManager?.name || '-'}</dd><dt>Joined</dt><dd>{fmtDate(e.joiningDate)}</dd>
        <dt>Skills</dt><dd>{(e.skills || []).length ? e.skills.map((s) => <span key={s} className="badge badge-info" style={{ marginRight: 4 }}>{s}</span>) : '-'}</dd>
      </dl>
      <Onboarding id={e._id} />
    </Modal>
  );
}

export default function Employees() {
  const [view, setView] = useState(null);
  const config = {
    title: 'Employees', subtitle: 'Employee directory and HR records', endpoint: '/users', singular: 'Employee', createLabel: 'Add employee',
    searchPlaceholder: 'Search by name, email, ID, designation or skill…', exportType: 'employees', emptyIcon: 'users',
    emptyTitle: 'No employees found', emptyText: 'Add your first employee to get started.',
    canCreate: (u) => u.role === 'admin', canEdit: (u) => u.role === 'admin', canDelete: (u, r) => u.role === 'admin' && r._id !== u._id,
    deleteMessage: (r) => `${r.name} will be permanently removed. Consider setting the status to Inactive instead to keep their history.`,
    onRowClick: (r) => setView(r),
    filters: [
      { key: 'department', label: 'Department', optionsFrom: { ...DEPARTMENTS } },
      { key: 'role', label: 'Role', options: opts([['admin', 'Admin'], ['manager', 'Manager'], ['employee', 'Employee']]) },
      { key: 'status', label: 'Status', options: opts([['active', 'Active'], ['inactive', 'Inactive']]) },
    ],
    columns: [
      { label: 'Employee', render: (r) => <UserCell user={r} sub={r.empId} /> },
      { label: 'Designation', key: 'designation' },
      { label: 'Department', render: (r) => r.department?.name || '-' },
      { label: 'Reports to', render: (r) => r.reportingManager?.name || '-' },
      { label: 'Role', render: (r) => <Badge>{r.role}</Badge> },
      { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
      { label: 'Joined', render: (r) => fmtDate(r.joiningDate) },
    ],
    fields: [
      { name: 'name', label: 'Full name', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'password', label: 'Temporary password', type: 'password', createOnly: true, help: 'Leave blank to use Welcome@123' },
      { name: 'designation', label: 'Designation', required: true },
      { name: 'department', label: 'Department', type: 'select', optionsFrom: DEPARTMENTS },
      { name: 'reportingManager', label: 'Reporting manager', type: 'select', optionsFrom: MANAGERS },
      { name: 'role', label: 'Role', type: 'select', required: true, default: 'employee', options: opts([['employee', 'Employee'], ['manager', 'Project Manager'], ['admin', 'Company Admin']]) },
      { name: 'status', label: 'Status', type: 'select', required: true, default: 'active', options: opts([['active', 'Active'], ['inactive', 'Inactive']]) },
      { name: 'phone', label: 'Phone' },
      { name: 'joiningDate', label: 'Joining date', type: 'date', default: () => new Date().toISOString().slice(0, 10) },
      { name: 'skills', label: 'Skills', help: 'Comma separated, e.g. React, Node.js', full: true },
    ],
    rowActions: [{ label: 'Reset password', show: (u, r) => u.role === 'admin' && r._id !== u._id, onClick: async ({ row, ui }) => {
      if (!(await ui.confirm(`Generate a new temporary password for ${row.name}?`, { okLabel: 'Reset' }))) return;
      const r = await api.post(`/users/${row._id}/reset-password`, {});
      ui.toast.success(`New temporary password for ${row.name}: ${r.temporaryPassword}`, 15000);
    } }],
    afterSave: (saved, mode, ui) => { if (mode === 'create') ui.toast.info('Employee added. If you left the password blank it is Welcome@123', 8000); },
  };
  return <><ResourcePage config={config} />{view && <Profile e={view} onClose={() => setView(null)} />}</>;
}
