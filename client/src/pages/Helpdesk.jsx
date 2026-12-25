import ResourcePage from '../components/ResourcePage';
import { Badge, UserCell } from '../components/ui';
import { fmtDate, idOf } from '../utils';
import { MANAGERS, opts } from '../options';

const CATEGORY = ['IT Support', 'HR', 'Payroll', 'Facilities', 'Access Request', 'Other'];
const PRIORITY = ['Low', 'Medium', 'High', 'Urgent'];
const STATUS = ['Open', 'In Progress', 'Resolved', 'Closed'];
const staff = (u) => u.role === 'admin' || u.role === 'manager';

export default function Helpdesk() {
  return <ResourcePage config={{
    title: 'Help desk', subtitle: 'Raise a request to IT, HR, payroll or facilities and track it until it is resolved', endpoint: '/tickets', singular: 'Ticket', createLabel: 'New ticket', emptyIcon: 'chat',
    searchPlaceholder: 'Search tickets…', emptyTitle: 'No tickets', emptyText: 'Create a ticket when you need help from your company.',
    canCreate: () => true, canEdit: (u, r) => staff(u) || (idOf(r.createdBy) === u._id && r.status === 'Open'), canDelete: (u, r) => u.role === 'admin' || (idOf(r.createdBy) === u._id && r.status === 'Open'),
    deleteMessage: (r) => `Ticket ${r.code} will be deleted.`,
    filters: [{ key: 'status', label: 'Status', options: opts(STATUS) }, { key: 'priority', label: 'Priority', options: opts(PRIORITY) }, { key: 'category', label: 'Category', options: opts(CATEGORY) }],
    columns: [
      { label: 'Ticket', render: (r) => <div><div className="strong">{r.subject}</div><div className="muted small">{r.code} · {r.category}</div></div> },
      { label: 'Raised by', render: (r) => <UserCell user={r.createdBy} sub="" /> },
      { label: 'Assigned to', render: (r) => r.assignedTo ? <UserCell user={r.assignedTo} sub="" /> : <span className="muted">Unassigned</span> },
      { label: 'Priority', render: (r) => <Badge>{r.priority}</Badge> },
      { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
      { label: 'Resolution', render: (r) => <span className="muted small clamp" style={{ display: 'inline-block', maxWidth: 220 }}>{r.resolution || '-'}</span> },
      { label: 'Raised', render: (r) => fmtDate(r.createdAt) },
    ],
    fields: [
      { name: 'subject', label: 'Subject', required: true, full: true },
      { name: 'category', label: 'Category', type: 'select', required: true, default: 'IT Support', options: opts(CATEGORY) },
      { name: 'priority', label: 'Priority', type: 'select', required: true, default: 'Medium', options: opts(PRIORITY) },
      { name: 'description', label: 'Describe the problem', type: 'textarea', rows: 4 },
      { name: 'status', label: 'Status', type: 'select', options: opts(STATUS), roles: ['admin', 'manager'], editOnly: true },
      { name: 'assignedTo', label: 'Assign to', type: 'select', optionsFrom: MANAGERS, emptyLabel: '— Unassigned —', roles: ['admin'], editOnly: true },
      { name: 'resolution', label: 'Resolution note', type: 'textarea', roles: ['admin', 'manager'], editOnly: true, help: 'Required before a ticket can be marked Resolved' },
    ],
  }} />;
}
