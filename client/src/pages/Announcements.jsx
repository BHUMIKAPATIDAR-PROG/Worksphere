import ResourcePage from '../components/ResourcePage';
import { Avatar, Badge, Icon } from '../components/ui';
import { fmtDate, idOf } from '../utils';
import { opts } from '../options';

export default function Announcements() {
  return (
    <ResourcePage config={{
      title: 'Company announcements', subtitle: 'Holidays, policy updates, new joiners and important notices', endpoint: '/announcements', singular: 'Announcement', createLabel: 'New announcement', emptyIcon: 'megaphone',
      emptyTitle: 'No announcements yet', limit: 12, searchPlaceholder: 'Search announcements…',
      canCreate: (u) => u.role === 'admin' || u.role === 'manager', canEdit: (u, r) => u.role === 'admin' || idOf(r.author) === u._id, canDelete: (u, r) => u.role === 'admin' || idOf(r.author) === u._id,
      filters: [{ key: 'category', label: 'Category', options: opts(['Notice', 'Holiday', 'Policy', 'New Joiner', 'Event']) }],
      afterSave: (s, m, ui) => { if (m === 'create') ui.toast.info('Everyone in your company was notified'); },
      columns: [],
      renderCard: (r, { canEdit, canDelete, edit, remove }) => (
        <article key={r._id} className={`mini-card ${r.pinned ? 'pinned' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><Badge>{r.category}</Badge>{r.pinned && <span className="muted small"><Icon name="pin" size={13} /> Pinned</span>}</div>
          <h4>{r.title}</h4><p style={{ whiteSpace: 'pre-wrap' }}>{r.body}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Avatar user={r.author} size={24} /><span className="muted small">{r.author?.name} · {fmtDate(r.createdAt)}</span></span>
            <span>{canEdit && <button className="icon-btn" aria-label="Edit" onClick={edit}><Icon name="edit" /></button>}{canDelete && <button className="icon-btn danger" aria-label="Delete" onClick={remove}><Icon name="trash" /></button>}</span>
          </div>
        </article>
      ),
      fields: [
        { name: 'title', label: 'Title', required: true, full: true }, { name: 'category', label: 'Category', type: 'select', required: true, default: 'Notice', options: opts(['Notice', 'Holiday', 'Policy', 'New Joiner', 'Event']) },
        { name: 'pinned', label: 'Pin', type: 'checkbox', checkLabel: 'Pin to the top' }, { name: 'isPublic', label: 'Visibility', type: 'checkbox', checkLabel: 'Show on the public company directory (title and short text only)' }, { name: 'body', label: 'Message', type: 'textarea', rows: 5, required: true },
      ],
    }} />
  );
}
