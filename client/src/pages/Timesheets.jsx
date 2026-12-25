import { api } from '../api';
import ResourcePage from '../components/ResourcePage';
import { Badge, UserCell } from '../components/ui';
import { fmtDate, idOf } from '../utils';
import { PROJECTS, USERS, opts } from '../options';

export default function Timesheets() {
  const rev = (status) => async ({ row, reload, ui }) => { await api.put(`/timesheets/${row._id}/review`, { status }); ui.toast.success(`Timesheet ${status.toLowerCase()}`); reload(); };
  const reviewer = (u, r) => (u.role === 'admin' || u.role === 'manager') && r.status === 'Submitted' && (idOf(r.user) !== u._id || u.role === 'admin');
  return (
    <ResourcePage config={{
      title: 'Timesheets', subtitle: 'Log daily working hours against projects', endpoint: '/timesheets', singular: 'Timesheet entry', createLabel: 'Log hours', emptyIcon: 'timer', emptyTitle: 'No time logged yet', exportType: 'timesheets', searchPlaceholder: 'Search description…',
      canCreate: () => true, canEdit: (u, r) => idOf(r.user) === u._id && r.status === 'Submitted', canDelete: (u, r) => (idOf(r.user) === u._id && r.status === 'Submitted') || u.role === 'admin',
      filters: [{ key: 'status', label: 'Status', options: opts(['Submitted', 'Approved', 'Rejected']) }, { key: 'project', label: 'Project', optionsFrom: PROJECTS }, { key: 'user', label: 'Employee', optionsFrom: USERS }],
      columns: [{ label: 'Date', render: (r) => fmtDate(r.date) }, { label: 'Employee', render: (r) => <UserCell user={r.user} /> }, { label: 'Project', render: (r) => r.project?.name }, { label: 'Hours', render: (r) => <span className="strong">{r.hours} h</span> }, { label: 'Work done', render: (r) => <span className="clamp" style={{ display: 'inline-block' }} title={r.description}>{r.description || '-'}</span> }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }],
      fields: [
        { name: 'project', label: 'Project', type: 'select', required: true, optionsFrom: PROJECTS }, { name: 'date', label: 'Date', type: 'date', required: true, default: () => new Date().toLocaleDateString('sv-SE') },
        { name: 'hours', label: 'Hours', type: 'number', required: true, min: 0.25, max: 24, step: 0.25, default: 8 }, { name: 'description', label: 'What did you work on?', type: 'textarea', full: true },
      ],
      rowActions: [{ label: 'Approve', kind: 'btn-outline-success', show: reviewer, onClick: rev('Approved') }, { label: 'Reject', kind: 'btn-outline-danger', show: reviewer, onClick: rev('Rejected') }],
    }} />
  );
}
