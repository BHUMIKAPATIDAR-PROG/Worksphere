import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Empty, ErrorBox, Icon, PageHeader, Pagination, Spinner } from '../components/ui';
import { timeAgo } from '../utils';

const ICON = { task: 'board', deadline: 'clock', announcement: 'megaphone', meeting: 'calendar', 'meeting-reminder': 'calendar', leave: 'calendar', chat: 'chat', success: 'check', performance: 'award', info: 'bell' };
export default function Notifications() {
  const { setUnread } = useAuth();
  const ui = useUi();
  const nav = useNavigate();
  const [page, setPage] = useState(1);
  const [only, setOnly] = useState(false);
  const [s, setS] = useState({ loading: true, data: [], pages: 1, total: 0, error: '' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setS((x) => ({ ...x, loading: true }));
    api.get(`/notifications?page=${page}&limit=15${only ? '&unread=true' : ''}`).then((r) => { setS({ loading: false, data: r.data, pages: r.pages, total: r.total, error: '' }); setUnread(r.unread); }).catch((e) => setS((x) => ({ ...x, loading: false, error: e.message })));
  }, [page, only, tick]); // eslint-disable-line
  const open = async (n) => { if (!n.read) { await api.put(`/notifications/${n._id}/read`).catch(() => {}); setTick((t) => t + 1); } if (n.link) nav(n.link); };
  return (
    <div className="page">
      <PageHeader title="Notifications" subtitle="Task assignments, approvals, meetings, deadlines and messages">
        <label className="check"><input type="checkbox" checked={only} onChange={(e) => { setOnly(e.target.checked); setPage(1); }} /> Unread only</label>
        <button className="btn" onClick={async () => { await api.put('/notifications/read-all'); ui.toast.success('All marked as read'); setTick((t) => t + 1); }}><Icon name="check" size={15} /> Mark all read</button>
        <button className="btn btn-ghost" onClick={async () => { const r = await api.del('/notifications'); ui.toast.success(r.message); setTick((t) => t + 1); }}><Icon name="trash" size={15} /> Clear read</button>
      </PageHeader>
      <div className="card">
        {s.error ? <ErrorBox message={s.error} onRetry={() => setTick((t) => t + 1)} /> : s.loading && !s.data.length ? <Spinner /> : !s.data.length ? <Empty icon="bell" title="You are all caught up" text="New notifications will appear here instantly." /> : s.data.map((n) => (
          <div key={n._id} className={`note ${n.read ? '' : 'unread'}`} style={{ cursor: n.link ? 'pointer' : 'default' }} onClick={() => open(n)}>
            <div className="stat-icon tone-indigo" style={{ width: 36, height: 36 }}><Icon name={ICON[n.type] || 'bell'} size={16} /></div>
            <div className="note-body"><div className="strong">{n.title}</div><div className="muted">{n.message}</div><div className="muted small">{timeAgo(n.createdAt)}</div></div>
            <button className="icon-btn danger" aria-label="Delete" onClick={async (e) => { e.stopPropagation(); await api.del(`/notifications/${n._id}`); setTick((t) => t + 1); }}><Icon name="trash" size={15} /></button>
          </div>
        ))}
        <Pagination page={page} pages={s.pages} total={s.total} limit={15} onPage={setPage} />
      </div>
    </div>
  );
}
