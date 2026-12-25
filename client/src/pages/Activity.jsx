import ResourcePage from '../components/ResourcePage';
import { Badge, UserCell } from '../components/ui';
import { fmtDateTime, timeAgo } from '../utils';
import { USERS, opts } from '../options';

export default function Activity() {
  return (
    <ResourcePage config={{
      title: 'Activity logs', subtitle: 'Audit trail of important actions in your company', endpoint: '/activity', limit: 15, emptyIcon: 'list', emptyTitle: 'No activity yet', searchPlaceholder: 'Search activity…',
      filters: [{ key: 'action', label: 'Action', options: opts(['create', 'update', 'delete', 'approve', 'reject', 'upload', 'login', 'check-in', 'check-out']) }, { key: 'entity', label: 'Module', options: opts(['Project', 'Task', 'Employee', 'Leave', 'Expense', 'Timesheet', 'Document', 'Announcement', 'Meeting', 'Attendance', 'Auth']) }, { key: 'user', label: 'User', optionsFrom: USERS }],
      columns: [{ label: 'When', render: (r) => <div>{timeAgo(r.createdAt)}<div className="muted small">{fmtDateTime(r.createdAt)}</div></div> }, { label: 'User', render: (r) => <UserCell user={r.user} sub="" /> }, { label: 'Action', render: (r) => <Badge kind={r.action === 'delete' || r.action === 'reject' ? 'danger' : r.action === 'create' || r.action === 'approve' ? 'success' : 'info'}>{r.action}</Badge> }, { label: 'Module', key: 'entity' }, { label: 'Details', render: (r) => r.message }],
    }} />
  );
}
