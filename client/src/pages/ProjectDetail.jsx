import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Avatar, Badge, Card, Empty, ErrorBox, Icon, PageHeader, ProgressBar, Spinner, StatCard, UserCell, useFetch } from '../components/ui';
import Kanban from '../components/Kanban';
import { FormModal } from '../components/ResourcePage';
import { projectConfig } from './Projects';
import { fileSize, fmtDate, idOf, money, timeAgo } from '../utils';
import { opts } from '../options';
import { TechTags } from '../components/ProjectInfo';

function Files({ project }) {
  const ui = useUi();
  const { user } = useAuth();
  const [add, setAdd] = useState(false);
  const { data, loading, error, reload } = useFetch(() => api.get(`/documents?project=${project._id}&limit=100`), [project._id]);
  const cfg = {
    endpoint: '/documents', singular: 'Document', createLabel: 'Upload document',
    toPayload: (p) => ({ ...p, project: project._id }),
    fields: [
      { name: 'file', label: 'File (max 10 MB)', type: 'file', required: true }, { name: 'title', label: 'Title', required: true },
      { name: 'category', label: 'Category', type: 'select', required: true, default: 'Project', options: opts(['Project', 'Shared']) },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  };
  return (
    <Card title="Project files" action={<button className="btn btn-primary btn-sm" onClick={() => setAdd(true)}><Icon name="plus" size={14} /> Upload</button>}>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data.data.length ? <Empty icon="file" title="No files yet" text="Upload requirement documents, designs or reports." /> : (
        <div className="list">{data.data.map((d) => (
          <div key={d._id} className="list-item"><div><div className="strong"><Icon name="paperclip" size={14} /> {d.title}</div><div className="muted small">{d.originalName} · {fileSize(d.size)} · {d.uploadedBy?.name} · {timeAgo(d.createdAt)}</div></div>
            <button className="btn btn-sm" onClick={() => api.download(`/documents/${d._id}/download`, d.originalName).catch((e) => ui.toast.error(e.message))}><Icon name="download" size={14} /> Download</button></div>
        ))}</div>
      )}
      {add && <FormModal config={cfg} onClose={() => setAdd(false)} onSaved={() => { setAdd(false); reload(); }} />}
    </Card>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const ui = useUi();
  const [tab, setTab] = useState('board');
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState('');
  const [comments, setComments] = useState(null);
  const { data: p, loading, error, reload } = useFetch(() => api.get(`/projects/${id}`).then((r) => { setComments(r.comments); return r; }), [id]);
  if (loading && !p) return <Spinner />;
  if (error) return <div className="page"><ErrorBox message={error} onRetry={reload} /><Link to="/projects">← Back to projects</Link></div>;
  const canEdit = projectConfig.canEdit(user, p);
  const post = async () => {
    if (!text.trim()) return;
    try { setComments(await api.post(`/projects/${id}/comments`, { text })); setText(''); } catch (e) { ui.toast.error(e.message); }
  };
  return (
    <div className="page">
      <PageHeader title={p.name} subtitle={`${p.code} · ${p.client?.name || 'Internal project'}`}>
        <Link to="/projects" className="btn btn-ghost">← Projects</Link>
        {canEdit && <button className="btn" onClick={() => setEdit(true)}><Icon name="edit" /> Edit project</button>}
      </PageHeader>
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <StatCard label="Status" value={<Badge>{p.status}</Badge>} icon="folder" />
        <StatCard label="Deadline" value={fmtDate(p.deadline)} icon="calendar" tone="amber" />
        <StatCard label="Tasks done" value={`${p.doneCount}/${p.taskCount}`} icon="check" tone="green" hint={p.overdueCount ? `${p.overdueCount} overdue` : 'None overdue'} />
        <div className="stat"><div style={{ flex: 1 }}><div className="stat-label" style={{ marginBottom: 6 }}>Progress (from tasks)</div><ProgressBar value={p.progress} /></div></div>
      </div>
      <div className="tabs" role="tablist">{[['board', 'Kanban board'], ['overview', 'Overview & team'], ['files', 'Files'], ['discussion', `Discussion (${comments?.length || 0})`]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'board' && <Kanban projectId={id} />}
      {tab === 'overview' && (
        <div className="grid grid-2">
          <Card title="Details"><dl className="kv">
            <dt>Topic</dt><dd>{p.topic || '-'}</dd><dt>Technology</dt><dd><TechTags list={p.technologies} max={20} /></dd><dt>Description</dt><dd>{p.description || '-'}</dd><dt>Client</dt><dd>{p.client?.name || 'Internal'}</dd><dt>Manager</dt><dd><UserCell user={p.manager} sub="" /></dd>
            <dt>Priority</dt><dd><Badge>{p.priority}</Badge></dd><dt>Start date</dt><dd>{fmtDate(p.startDate)}</dd><dt>Deadline</dt><dd>{fmtDate(p.deadline)}</dd><dt>Budget</dt><dd>{p.budget ? money(p.budget) : '-'}</dd>
          </dl></Card>
          {!!p.workScope?.length && <Card title={`Work / modules (${p.workScope.length})`}><ul className="work-list">{p.workScope.map((w) => <li key={w}>{w}</li>)}</ul></Card>}
          <Card title={`Team (${p.members.length})`}><div className="list">{p.members.map((m) => <div key={m._id} className="list-item"><UserCell user={m} /><button className="btn btn-sm btn-ghost" onClick={() => nav(`/chat?dm=${m._id}`)} disabled={m._id === user._id}>Message</button></div>)}</div></Card>
        </div>
      )}
      {tab === 'files' && <Files project={p} />}
      {tab === 'discussion' && (
        <Card title="Project discussion">
          {!comments?.length ? <Empty icon="chat" title="No comments yet" text="Start the conversation about this project." /> : comments.map((c) => (<div key={c._id} className="comment"><Avatar user={c.user} size={32} /><div><div><span className="strong">{c.user?.name}</span> <span className="muted small">{timeAgo(c.createdAt)}</span></div><div>{c.text}</div></div></div>))}
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><input className="input" placeholder="Add a comment…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && post()} /><button className="btn btn-primary" onClick={post}>Post</button></div>
        </Card>
      )}
      {edit && <FormModal config={projectConfig} row={p} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />}
    </div>
  );
}
