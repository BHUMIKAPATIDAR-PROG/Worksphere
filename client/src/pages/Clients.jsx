import ResourcePage from '../components/ResourcePage';

export default function Clients() {
  return <ResourcePage config={{
    title: 'Clients', subtitle: 'Companies you build projects for', endpoint: '/clients', singular: 'Client', createLabel: 'New client', emptyIcon: 'building',
    searchPlaceholder: 'Search clients…', canCreate: () => true, canEdit: () => true, canDelete: (u) => u.role === 'admin',
    columns: [
      { label: 'Client', render: (r) => <span className="strong">{r.name}</span> }, { label: 'Industry', key: 'industry' },
      { label: 'Contact', render: (r) => <div>{r.contactName || '-'}<div className="muted small">{r.email}</div></div> }, { label: 'Phone', key: 'phone' }, { label: 'Projects', key: 'projectCount' },
    ],
    fields: [
      { name: 'name', label: 'Client name', required: true }, { name: 'industry', label: 'Industry' }, { name: 'contactName', label: 'Contact person' },
      { name: 'email', label: 'Contact email', type: 'email' }, { name: 'phone', label: 'Phone' },
    ],
  }} />;
}
