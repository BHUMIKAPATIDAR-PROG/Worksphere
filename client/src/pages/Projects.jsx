import { useNavigate } from 'react-router-dom';
import ResourcePage from '../components/ResourcePage';
import { AvatarStack, Badge, ProgressBar, UserCell } from '../components/ui';
import { TechTags, WorkList } from '../components/ProjectInfo';
import { fmtDate, idOf, money } from '../utils';
import { CLIENTS, MANAGERS, USERS, opts } from '../options';

const STATUS = ['Planning', 'In Progress', 'Review', 'Completed', 'On Hold'];
const PRIORITY = ['Low', 'Medium', 'High', 'Critical'];

export const projectConfig = {
  title: 'Projects', subtitle: 'Client projects, teams and delivery progress', endpoint: '/projects', singular: 'Project', createLabel: 'New project', emptyIcon: 'folder',
  searchPlaceholder: 'Search by name, code, topic or technology…', exportType: 'projects',
  canCreate: (u) => u.role === 'admin' || u.role === 'manager',
  canEdit: (u, r) => u.role === 'admin' || idOf(r.manager) === u._id,
  canDelete: (u) => u.role === 'admin',
  deleteMessage: (r) => `"${r.name}" and all of its tasks will be permanently deleted.`,
  filters: [
    { key: 'status', label: 'Status', options: opts(STATUS) },
    { key: 'priority', label: 'Priority', options: opts(PRIORITY) },
    { key: 'client', label: 'Client', optionsFrom: CLIENTS },
  ],
  columns: [
    { label: 'Project', render: (r) => <div><div className="strong">{r.name}</div><div className="muted small">{r.code} · {r.client?.name || 'Internal'}</div></div> },
    { label: 'Topic & technology', render: (r) => <div style={{ minWidth: 200 }}><div>{r.topic || <span className="muted">-</span>}</div><div style={{ marginTop: 4 }}><TechTags list={r.technologies} max={3} /></div></div> },
    { label: 'Work', render: (r) => <div style={{ minWidth: 180 }}><WorkList list={r.workScope} max={2} /></div> },
    { label: 'Manager', render: (r) => <UserCell user={r.manager} sub="" /> },
    { label: 'Team', render: (r) => <AvatarStack users={r.members} /> },
    { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { label: 'Priority', render: (r) => <Badge>{r.priority}</Badge> },
    { label: 'Progress', render: (r) => <div><ProgressBar value={r.progress} /><div className="muted small">{r.doneCount}/{r.taskCount} tasks{r.overdueCount ? <span style={{ color: 'var(--danger)' }}> · {r.overdueCount} overdue</span> : ''}</div></div> },
    { label: 'Deadline', render: (r) => fmtDate(r.deadline) },
  ],
  fields: [
    { name: 'name', label: 'Project name', required: true },
    { name: 'client', label: 'Client', type: 'select', optionsFrom: CLIENTS, emptyLabel: '— Internal project —' },
    { name: 'manager', label: 'Project manager', type: 'select', optionsFrom: MANAGERS, roles: ['admin'] },
    { name: 'status', label: 'Status', type: 'select', required: true, default: 'Planning', options: opts(STATUS) },
    { name: 'priority', label: 'Priority', type: 'select', required: true, default: 'Medium', options: opts(PRIORITY) },
    { name: 'budget', label: 'Budget (₹)', type: 'number', min: 0 },
    { name: 'startDate', label: 'Start date', type: 'date' },
    { name: 'deadline', label: 'Deadline', type: 'date' },
    { name: 'members', label: 'Team members', type: 'multiselect', optionsFrom: USERS },
    { name: 'topic', label: 'Project topic / domain', help: 'e.g. Healthcare / Hospital ERP', full: true },
    { name: 'technologies', label: 'Technologies used', help: 'Comma separated, e.g. React, Node.js, MongoDB', full: true },
    { name: 'workScope', label: 'Work / modules to deliver', type: 'textarea', help: 'One per line or comma separated, e.g. Login, Payments, Admin dashboard', full: true },
    { name: 'description', label: 'Description', type: 'textarea' },
  ],
};

export default function Projects() {
  const nav = useNavigate();
  return <ResourcePage config={{ ...projectConfig, onRowClick: (r) => nav(`/projects/${r._id}`) }} />;
}
export { money };
