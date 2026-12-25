import ResourcePage from '../components/ResourcePage';
import { Badge, Icon, UserCell } from '../components/ui';
import { api } from '../api';
import { fileSize, fmtDate, idOf } from '../utils';
import { PROJECTS, opts } from '../options';

export default function Documents() {
  const own = (u, r) => u.role === 'admin' || idOf(r.uploadedBy) === u._id;
  return (
    <ResourcePage config={{
      title: 'Documents', subtitle: 'Company policies, handbooks and shared project files with permission-based access', endpoint: '/documents', singular: 'Document', createLabel: 'Upload document', emptyIcon: 'file',
      emptyTitle: 'No documents', searchPlaceholder: 'Search documents…', canCreate: () => true, canEdit: own, canDelete: own,
      deleteMessage: (r) => `"${r.title}" will be permanently deleted for everyone.`,
      filters: [{ key: 'category', label: 'Category', options: opts(['Policy', 'Handbook', 'Project', 'Shared', 'Finance']) }, { key: 'project', label: 'Project', optionsFrom: PROJECTS }],
      columns: [
        { label: 'Document', render: (r) => <div><div className="strong"><Icon name="file" size={14} /> {r.title}</div><div className="muted small clamp" title={r.description}>{r.description || r.originalName}</div></div> },
        { label: 'Category', render: (r) => <Badge kind="info">{r.category}</Badge> },
        { label: 'Access', render: (r) => <Badge kind={r.visibility === 'all' ? 'success' : r.visibility === 'managers' ? 'warn' : 'danger'}>{r.visibility === 'all' ? 'Everyone' : r.visibility === 'managers' ? 'Managers' : 'Admins only'}</Badge> },
        { label: 'Project', render: (r) => r.project?.name || '-' }, { label: 'Size', render: (r) => fileSize(r.size) },
        { label: 'Uploaded by', render: (r) => <UserCell user={r.uploadedBy} sub={fmtDate(r.createdAt)} /> },
      ],
      fields: [
        { name: 'file', label: 'File (PDF, Office, image, text, zip - max 10 MB)', type: 'file', required: true, createOnly: true },
        { name: 'title', label: 'Title', required: true },
        { name: 'category', label: 'Category', type: 'select', required: true, default: 'Shared', options: opts(['Shared', 'Project', 'Policy', 'Handbook', 'Finance']) },
        { name: 'visibility', label: 'Who can see it', type: 'select', required: true, default: 'all', roles: ['admin', 'manager'], options: opts([['all', 'Everyone in the company'], ['managers', 'Managers and admins'], ['admin', 'Admins only']]) },
        { name: 'project', label: 'Project (optional)', type: 'select', optionsFrom: PROJECTS, createOnly: true },
        { name: 'description', label: 'Description', type: 'textarea' },
      ],
      rowActions: [{ label: 'Download', onClick: ({ row }) => api.download(`/documents/${row._id}/download`, row.originalName) }],
    }} />
  );
}
