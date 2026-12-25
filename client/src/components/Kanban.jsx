import { useEffect, useState } from 'react';
import { api, qs } from '../api';
import { useAuth, useUi } from '../context';
import { Avatar, Badge, Empty, ErrorBox, Icon, Modal, Spinner, useDebounce } from './ui';
import { useOptions } from './ResourcePage';
import { PROJECTS, USERS, opts } from '../options';
import { TASK_STATUS, fileSize, fmtDate, fmtDateTime, idOf, isOverdue, timeAgo, toDateInput } from '../utils';

const COLUMNS = ['todo', 'in_progress', 'review', 'completed'];
const PRIORITY = ['Low', 'Medium', 'High', 'Critical'];
const isStaff = (u) => u.role === 'admin' || u.role === 'manager';

function TaskFiles({ taskId }) {
  const ui = useUi();
  const { user } = useAuth();
  const [files, setFiles] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.get(`/documents?task=${taskId}&limit=50`).then((r) => setFiles(r.data)).catch(() => setFiles([]));
  useEffect(() => { load(); }, [taskId]);
  const upload = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    const fd = new FormData(); fd.append('file', file); fd.append('title', file.name); fd.append('task', taskId);
    setBusy(true);
    try { await api.upload('/documents', fd); ui.toast.success('File attached'); load(); } catch (err) { ui.toast.error(err.message); } finally { setBusy(false); }
  };
  const remove = async (d) => { if (!(await ui.confirm(`Remove "${d.originalName}"?`, { danger: true, okLabel: 'Remove' }))) return; try { await api.del(`/documents/${d._id}`); load(); } catch (err) { ui.toast.error(err.message); } };
  return (
    <div style={{ marginTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}><h4>Attachments ({files?.length || 0})</h4>
        <label className="btn btn-sm" style={{ cursor: 'pointer' }}><Icon name="paperclip" size={14} /> {busy ? 'Uploading…' : 'Attach file'}<input type="file" hidden disabled={busy} onChange={upload} /></label></div>
      {!files?.length ? <div className="muted small">No files attached to this task (max 10 MB each).</div> : <div className="list">{files.map((d) => (
        <div key={d._id} className="list-item"><div><div className="strong">{d.originalName}</div><div className="muted small">{d.uploadedBy?.name} · {fileSize(d.size)}</div></div>
          <div style={{ display: 'flex', gap: 6 }}><button className="btn btn-sm" onClick={() => api.download(`/documents/${d._id}/download`, d.originalName).catch((err) => ui.toast.error(err.message))}><Icon name="download" size={14} /></button>
            {(user.role === 'admin' || d.uploadedBy?._id === user._id) && <button className="btn btn-sm btn-outline-danger" onClick={() => remove(d)}><Icon name="trash" size={14} /></button>}</div></div>))}</div>}
    </div>
  );
}

function TaskModal({ task, projectId, onClose, onSaved, onDeleted }) {
  const { user } = useAuth();
  const ui = useUi();
  const creating = !task;
  const mine = task && idOf(task.assignee) === user._id;
  const staff = isStaff(user);
  const canEdit = creating || staff || (mine && task.status !== 'completed');
  const [f, setF] = useState(() => ({
    title: task?.title || '', description: task?.description || '', project: idOf(task?.project) || projectId || '', assignee: idOf(task?.assignee) || '',
    status: task?.status || 'todo', priority: task?.priority || 'Medium', dueDate: toDateInput(task?.dueDate), estimatedHours: task?.estimatedHours ?? '', actualHours: task?.actualHours ?? '',
  }));
  const [comments, setComments] = useState(task?.comments || []);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const users = useOptions(USERS, staff);
  const projects = useOptions(PROJECTS, staff && !projectId);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const statusOptions = staff ? COLUMNS : COLUMNS.filter((s) => s !== 'completed' || task?.status === 'completed');

  const save = async () => {
    setError('');
    if (staff && !f.title.trim()) return setError('Title is required');
    if (creating && !f.project) return setError('Please choose a project');
    setSaving(true);
    try {
      const body = staff ? { ...f, estimatedHours: Number(f.estimatedHours) || 0, actualHours: Number(f.actualHours) || 0, dueDate: f.dueDate || null } : { status: f.status, actualHours: Number(f.actualHours) || 0 };
      const saved = creating ? await api.post('/tasks', body) : await api.put(`/tasks/${task._id}`, body);
      ui.toast.success(creating ? 'Task created' : 'Task updated');
      onSaved(saved);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  const addComment = async () => {
    if (!text.trim()) return;
    try { setComments(await api.post(`/tasks/${task._id}/comments`, { text })); setText(''); } catch (e) { ui.toast.error(e.message); }
  };
  const remove = async () => {
    if (!(await ui.confirm(`Delete task "${task.title}"?`, { danger: true, okLabel: 'Delete' }))) return;
    try { await api.del(`/tasks/${task._id}`); ui.toast.success('Task deleted'); onDeleted(task); } catch (e) { ui.toast.error(e.message); }
  };

  return (
    <Modal title={creating ? 'New task' : 'Task details'} onClose={onClose} size="modal-lg"
      footer={<>{!creating && staff && <button className="btn btn-outline-danger" style={{ marginRight: 'auto' }} onClick={remove}><Icon name="trash" /> Delete</button>}<button className="btn btn-ghost" onClick={onClose}>Close</button>{canEdit && <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : creating ? 'Create task' : 'Save changes'}</button>}</>}>
      <div className="form-grid">
        <div className="form-row full"><label>Title{staff && <span className="req"> *</span>}</label><input className="input" value={f.title} onChange={set('title')} disabled={!staff} /></div>
        {creating && !projectId && <div className="form-row full"><label>Project <span className="req">*</span></label><select className="input" value={f.project} onChange={set('project')}><option value="">Select project…</option>{projects.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>}
        {task && !staff && <div className="form-row full"><label>Project</label><div>{task.project?.name}</div></div>}
        <div className="form-row full"><label>Description</label><textarea className="input" rows={3} value={f.description} onChange={set('description')} disabled={!staff} /></div>
        {staff && <div className="form-row"><label>Assignee</label><select className="input" value={f.assignee} onChange={set('assignee')}><option value="">Unassigned</option>{users.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>}
        {!staff && task && <div className="form-row"><label>Assignee</label><div>{task.assignee?.name || 'Unassigned'}</div></div>}
        <div className="form-row"><label>Status</label><select className="input" value={f.status} onChange={set('status')} disabled={!canEdit}>{statusOptions.map((s) => <option key={s} value={s}>{TASK_STATUS[s]}</option>)}</select>{!staff && <div className="help">Move to Review when done - your manager approves it.</div>}</div>
        <div className="form-row"><label>Priority</label>{staff ? <select className="input" value={f.priority} onChange={set('priority')}>{PRIORITY.map((p) => <option key={p}>{p}</option>)}</select> : <div><Badge>{f.priority}</Badge></div>}</div>
        <div className="form-row"><label>Due date</label><input className="input" type="date" value={f.dueDate} onChange={set('dueDate')} disabled={!staff} /></div>
        <div className="form-row"><label>Estimated hours</label><input className="input" type="number" min="0" value={f.estimatedHours} onChange={set('estimatedHours')} disabled={!staff} /></div>
        <div className="form-row"><label>Actual hours</label><input className="input" type="number" min="0" step="0.5" value={f.actualHours} onChange={set('actualHours')} disabled={!canEdit} /></div>
        {error && <div className="form-error full" role="alert">{error}</div>}
      </div>
      {!creating && (
        <div style={{ marginTop: 22 }}>
          <h4 style={{ marginBottom: 8 }}>Comments ({comments.length})</h4>
          {comments.map((c) => (<div key={c._id} className="comment"><Avatar user={c.user} size={30} /><div><div><span className="strong">{c.user?.name}</span> <span className="muted small">{timeAgo(c.createdAt)}</span></div><div>{c.text}</div></div></div>))}
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><input className="input" placeholder="Write a comment…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addComment()} /><button className="btn" onClick={addComment}>Post</button></div>
          <TaskFiles taskId={task._id} />
          <div className="muted small" style={{ marginTop: 10 }}>Created {fmtDateTime(task.createdAt)}{task.completedAt ? ` · Completed ${fmtDateTime(task.completedAt)}` : ''}</div>
        </div>
      )}
    </Modal>
  );
}

/** Drag-and-drop Kanban board. Every move is saved to the API; the server enforces who may move what. */
export default function Kanban({ projectId }) {
  const { user } = useAuth();
  const ui = useUi();
  const staff = isStaff(user);
  const [tasks, setTasks] = useState([]);
  const [state, setState] = useState({ loading: true, error: '' });
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [priority, setPriority] = useState('all');
  const [assignee, setAssignee] = useState('all');
  const [overdue, setOverdue] = useState(false);
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const [modal, setModal] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api.get(`/tasks${qs({ limit: 500, project: projectId, q: dq, priority, assignee, overdue: overdue ? 'true' : '' })}`)
      .then((r) => alive && (setTasks(r.data), setState({ loading: false, error: '' }))).catch((e) => alive && setState({ loading: false, error: e.message }));
    return () => { alive = false; };
  }, [projectId, dq, priority, assignee, overdue, tick]);

  const canMove = (t, to) => {
    if (staff) return true;
    if (idOf(t.assignee) !== user._id) return false;
    return to !== 'completed' && t.status !== 'completed';
  };
  const move = async (t, to) => {
    if (t.status === to) return;
    if (!canMove(t, to)) return ui.toast.error(idOf(t.assignee) !== user._id && !staff ? 'You can only move your own tasks' : to === 'completed' ? 'Only a manager can approve and complete a task. Move it to Review instead' : 'You cannot move this task');
    const prev = tasks;
    setTasks((list) => list.map((x) => (x._id === t._id ? { ...x, status: to } : x)));
    try { const saved = await api.put(`/tasks/${t._id}`, { status: to }); setTasks((list) => list.map((x) => (x._id === t._id ? saved : x))); ui.toast.success(`Moved to ${TASK_STATUS[to]}`, 2000); }
    catch (e) { setTasks(prev); ui.toast.error(e.message); }
  };
  const replace = (saved) => { setTasks((list) => (list.some((x) => x._id === saved._id) ? list.map((x) => (x._id === saved._id ? saved : x)) : [saved, ...list])); setModal(null); if (!tasks.some((x) => x._id === saved._id)) setTick((n) => n + 1); };

  return (
    <div>
      <div className="toolbar" style={{ border: '1px solid var(--border)', borderRadius: 12, background: 'var(--surface)', marginBottom: 14 }}>
        <div className="search-box"><Icon name="search" size={16} /><input className="input" placeholder="Search tasks…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search tasks" /></div>
        <select className="input input-sm" value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Assignee"><option value="all">All assignees</option><option value="me">Assigned to me</option></select>
        <select className="input input-sm" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority"><option value="all">All priorities</option>{PRIORITY.map((p) => <option key={p}>{p}</option>)}</select>
        <label className="check"><input type="checkbox" checked={overdue} onChange={(e) => setOverdue(e.target.checked)} /> Overdue only</label>
        {staff && <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setModal({})}><Icon name="plus" /> New task</button>}
      </div>
      {state.error ? <ErrorBox message={state.error} onRetry={() => setTick((n) => n + 1)} /> : state.loading && !tasks.length ? <Spinner /> : (
        <div className="board">
          {COLUMNS.map((col) => {
            const list = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className={`col ${over === col ? 'drop' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(col); }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); setOver(null); const t = tasks.find((x) => x._id === drag); if (t) move(t, col); setDrag(null); }}>
                <div className="col-head"><span>{TASK_STATUS[col]}</span><span className="count">{list.length}</span></div>
                <div className="col-body">
                  {list.map((t) => (
                    <div key={t._id} className={`task ${drag === t._id ? 'dragging' : ''} ${isOverdue(t) ? 'overdue' : ''}`} draggable onDragStart={(e) => { setDrag(t._id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t._id); }} onDragEnd={() => { setDrag(null); setOver(null); }} onClick={() => setModal({ task: t })}>
                      <div className="task-title">{t.title}</div>
                      {!projectId && <div className="muted small">{t.project?.name}</div>}
                      <div className="tags"><Badge>{t.priority}</Badge>{isOverdue(t) && <Badge kind="danger">Overdue</Badge>}</div>
                      <div className="task-meta"><span className="muted small">{t.dueDate ? `Due ${fmtDate(t.dueDate)}` : 'No due date'}</span><Avatar user={t.assignee} size={24} /></div>
                      <div className="task-meta muted small"><span>⏱ {t.actualHours}/{t.estimatedHours} h</span>{t.comments?.length > 0 && <span>💬 {t.comments.length}</span>}</div>
                      <div className="task-meta" onClick={(e) => e.stopPropagation()}>
                        <select className="input input-sm" style={{ minWidth: 0, flex: 1 }} value={t.status} aria-label="Move task" onChange={(e) => move(t, e.target.value)}>{COLUMNS.map((s) => <option key={s} value={s}>{TASK_STATUS[s]}</option>)}</select>
                        {staff && t.status === 'review' && <button className="btn btn-sm btn-success" onClick={() => move(t, 'completed')}>Approve</button>}
                      </div>
                    </div>
                  ))}
                  {!list.length && <div className="muted small" style={{ textAlign: 'center', padding: 16 }}>No tasks</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!state.loading && !tasks.length && !state.error && <Empty icon="board" title="No tasks to show" text={staff ? 'Create a task to get started.' : 'Tasks assigned to you will appear here.'} />}
      {modal && <TaskModal task={modal.task} projectId={projectId} onClose={() => setModal(null)} onSaved={replace} onDeleted={(t) => { setTasks((l) => l.filter((x) => x._id !== t._id)); setModal(null); }} />}
    </div>
  );
}
