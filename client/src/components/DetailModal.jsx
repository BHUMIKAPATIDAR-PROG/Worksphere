import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Avatar, Badge, Empty, ErrorBox, Modal, Spinner, UserCell, ProgressBar, useFetch } from './ui';
import { ProjectSummary } from './ProjectInfo';
import { fmtDate, fmtDateTime, fmtTime, isOverdue, TASK_STATUS } from '../utils';

const Phone = ({ v }) => v ? <a href={`tel:${v.replace(/\s/g, '')}`} onClick={(e) => e.stopPropagation()}>{v}</a> : <span className="muted">-</span>;

function Employees({ rows, go }) {
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>#</th><th>Employee</th><th>Emp ID</th><th>Designation</th><th>Department</th><th>Mobile no.</th><th>Email</th></tr></thead>
      <tbody>{rows.map((u, i) => (
        <tr key={u._id} className="row-click" onClick={() => go('/employees')}>
          <td className="muted">{i + 1}</td><td><UserCell user={u} sub="" /></td><td className="nowrap">{u.empId}</td><td>{u.designation}</td>
          <td><Badge kind="info">{u.department?.name || 'Unassigned'}</Badge></td><td className="nowrap"><Phone v={u.phone} /></td><td className="muted">{u.email}</td>
        </tr>))}</tbody>
    </table></div>
  );
}

function Present({ rows, go, everyone }) {
  return (
    <>
      <p className="muted small" style={{ marginBottom: 10 }}>{rows.length} of {everyone} active employees have checked in today.</p>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Employee</th><th>Department</th><th>Mobile no.</th><th>Check-in</th><th>Status</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r._id} className="row-click" onClick={() => go('/attendance')}>
            <td><UserCell user={r.user} sub={r.user?.designation} /></td><td>{r.user?.department?.name || '-'}</td><td className="nowrap"><Phone v={r.user?.phone} /></td><td>{fmtTime(r.checkIn)}</td><td><Badge>{r.status}</Badge></td>
          </tr>))}</tbody>
      </table></div>
    </>
  );
}

function Tasks({ rows, go }) {
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Task</th><th>Project</th><th>Assigned to</th><th>Department</th><th>Priority</th><th>Status</th><th>Due</th></tr></thead>
      <tbody>{rows.map((t) => (
        <tr key={t._id} className="row-click" onClick={() => go(t.project?._id ? `/projects/${t.project._id}` : '/tasks')}>
          <td><div className="strong">{t.title}</div></td><td>{t.project?.name || '-'}</td><td>{t.assignee ? <UserCell user={t.assignee} sub="" /> : <span className="muted">Unassigned</span>}</td>
          <td>{t.assignee?.department?.name || '-'}</td><td><Badge>{t.priority}</Badge></td><td><Badge>{TASK_STATUS[t.status] || t.status}</Badge></td>
          <td className="nowrap" style={isOverdue(t) ? { color: 'var(--danger)', fontWeight: 600 } : undefined}>{fmtDate(t.dueDate)}{isOverdue(t) ? ' · overdue' : ''}</td>
        </tr>))}</tbody>
    </table></div>
  );
}

function Meetings({ rows, go }) {
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Meeting</th><th>When</th><th>Location</th><th>Organizer</th><th>Participants</th></tr></thead>
      <tbody>{rows.map((m) => (
        <tr key={m._id} className="row-click" onClick={() => go('/meetings')}>
          <td className="strong">{m.title}</td><td>{fmtDateTime(m.start)}</td><td>{m.location || '-'}</td><td><UserCell user={m.organizer} sub="" /></td><td>{m.participantCount}</td>
        </tr>))}</tbody>
    </table></div>
  );
}

function Approvals({ rows, go }) {
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Type</th><th>Requested by</th><th>Department</th><th>Mobile no.</th><th>Details</th><th>Date</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={`${r.type}${r._id}`} className="row-click" onClick={() => go(r.link)}>
          <td><Badge kind="warn">{r.type}</Badge></td><td><UserCell user={r.user} sub="" /></td><td>{r.user?.department?.name || '-'}</td><td className="nowrap"><Phone v={r.user?.phone} /></td><td>{r.summary}</td><td>{fmtDate(r.date)}</td>
        </tr>))}</tbody>
    </table></div>
  );
}

/** Pop-up with the real records behind a dashboard number. */
export default function DetailModal({ kind, filter = '', title, onClose }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useFetch(() => api.get(`/dashboard/details/${kind}?filter=${filter}`), [kind, filter]);
  const go = (path) => { onClose(); nav(path); };
  const rows = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    return s ? data.rows.filter((r) => JSON.stringify(r).toLowerCase().includes(s)) : data.rows;
  }, [data, q]);
  const body = () => {
    if (loading && !data) return <Spinner />;
    if (error) return <ErrorBox message={error} onRetry={reload} />;
    if (!data.rows.length) return <Empty icon="list" title="Nothing to show" text="There are no records for this card right now." />;
    if (!rows.length) return <Empty icon="search" title="No match" text="Try a different search." />;
    if (kind === 'employees') return <Employees rows={rows} go={go} />;
    if (kind === 'present') return <Present rows={rows} go={go} everyone={data.everyone} />;
    if (kind === 'tasks') return <Tasks rows={rows} go={go} />;
    if (kind === 'meetings') return <Meetings rows={rows} go={go} />;
    if (kind === 'approvals') return <Approvals rows={rows} go={go} />;
    if (kind === 'projects') return <div className="proj-grid">{rows.map((p) => <ProjectSummary key={p._id} p={p} onClick={() => go(`/projects/${p._id}`)} />)}</div>;
    return null;
  };
  return (
    <Modal title={`${title}${data ? ` (${data.total})` : ''}`} size="modal-xl" onClose={onClose}>
      {data?.rows.length > 5 && <input className="input" style={{ marginBottom: 12 }} placeholder="Search in this list…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />}
      {body()}
    </Modal>
  );
}
