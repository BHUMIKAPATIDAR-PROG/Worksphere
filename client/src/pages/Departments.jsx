import { useState } from 'react';
import ResourcePage from '../components/ResourcePage';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { UserCell } from '../components/ui';
import { MANAGERS } from '../options';

export default function Departments() {
  const { user } = useAuth();
  const ui = useUi();
  const [n, setN] = useState(0);
  const addDefaults = async () => { try { const r = await api.post('/departments/defaults', {}); ui.toast.success(r.message); setN(n + 1); } catch (e) { ui.toast.error(e.message); } };
  return <ResourcePage key={n} config={{
    headerExtra: user.role === 'admin' ? <button className="btn" onClick={addDefaults}>Add standard departments</button> : null,
    title: 'Departments', subtitle: 'Teams and their heads', endpoint: '/departments', singular: 'Department', createLabel: 'New department', emptyIcon: 'building',
    searchPlaceholder: 'Search departments…', canCreate: (u) => u.role === 'admin', canEdit: (u) => u.role === 'admin', canDelete: (u) => u.role === 'admin',
    columns: [
      { label: 'Department', render: (r) => <span className="strong">{r.name}</span> },
      { label: 'Head', render: (r) => <UserCell user={r.head} /> },
      { label: 'Active members', key: 'memberCount' },
      { label: 'Description', render: (r) => <span className="muted clamp" style={{ display: 'inline-block' }}>{r.description || '-'}</span> },
    ],
    fields: [
      { name: 'name', label: 'Department name', required: true },
      { name: 'head', label: 'Department head', type: 'select', optionsFrom: MANAGERS },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  }} />;
}
