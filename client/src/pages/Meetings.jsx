import { useState } from 'react';
import ResourcePage from '../components/ResourcePage';
import { AvatarStack, Badge, UserCell } from '../components/ui';
import { fmtDate, fmtTime, idOf } from '../utils';
import { PROJECTS, USERS, opts } from '../options';

export default function Meetings() {
  const [open, setOpen] = useState(null);
  const now = Date.now();
  return (
    <ResourcePage config={{
      title: 'Meetings', subtitle: 'Schedule meetings, invite colleagues and get reminders', endpoint: '/meetings', singular: 'Meeting', createLabel: 'Schedule meeting', emptyIcon: 'calendar',
      emptyTitle: 'No meetings', searchPlaceholder: 'Search meetings…', canCreate: () => true,
      canEdit: (u, r) => u.role === 'admin' || idOf(r.organizer) === u._id, canDelete: (u, r) => u.role === 'admin' || idOf(r.organizer) === u._id,
      sortBy: (fv) => (fv.when === 'past' ? '-start' : 'start'),
      filters: [{ key: 'when', label: 'When', default: 'upcoming', options: opts([['upcoming', 'Upcoming'], ['past', 'Past']]) }, { key: 'project', label: 'Project', optionsFrom: PROJECTS }],
      columns: [
        { label: 'Meeting', render: (r) => <div><div className="strong">{r.title}</div><div className="muted small clamp" title={r.agenda}>{r.agenda || 'No agenda'}</div></div> },
        { label: 'When', render: (r) => { const live = new Date(r.start) <= now && new Date(r.end) >= now; return <div>{fmtDate(r.start)}<div className="muted small">{fmtTime(r.start)} - {fmtTime(r.end)}</div>{live && <Badge kind="success">Live now</Badge>}</div>; } },
        { label: 'Organizer', render: (r) => <UserCell user={r.organizer} sub="" /> }, { label: 'Participants', render: (r) => <AvatarStack users={r.participants} /> },
        { label: 'Where', render: (r) => r.location }, { label: 'Project', render: (r) => r.project?.name || '-' },
      ],
      fields: [
        { name: 'title', label: 'Title', required: true, full: true },
        { name: 'start', label: 'Starts', type: 'datetime', required: true }, { name: 'end', label: 'Ends', type: 'datetime', required: true },
        { name: 'location', label: 'Location / link', default: 'Google Meet' }, { name: 'project', label: 'Related project', type: 'select', optionsFrom: PROJECTS },
        { name: 'participants', label: 'Participants', type: 'multiselect', optionsFrom: USERS }, { name: 'agenda', label: 'Agenda', type: 'textarea' },
      ],
    }} />
  );
}
