import { useState } from 'react';
import { api, qs } from '../api';
import { useAuth, useUi } from '../context';
import { Badge, Card, ErrorBox, Icon, PageHeader, Spinner, StatCard, useDebounce, useFetch } from '../components/ui';
import { Donut, Lines } from '../components/charts';
import { fmtDate } from '../utils';

export default function SuperAdmin() {
  const ui = useUi();
  const { user, logout } = useAuth();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [status, setStatus] = useState('all');
  const stats = useFetch(() => api.get('/super/stats'), []);
  const list = useFetch(() => api.get(`/super/companies${qs({ q: dq, status })}`), [dq, status]);
  const refresh = () => { stats.reload(); list.reload(); };
  const update = async (c, body) => { try { await api.put(`/super/companies/${c._id}`, body); ui.toast.success('Company updated'); refresh(); } catch (e) { ui.toast.error(e.message); } };
  const remove = async (c) => {
    if (!(await ui.confirm(`Permanently delete "${c.name}" with all of its employees, projects, tasks and files? This cannot be undone.`, { title: 'Delete company?', danger: true, okLabel: 'Delete everything' }))) return;
    try { await api.del(`/super/companies/${c._id}`); ui.toast.success('Company deleted'); refresh(); } catch (e) { ui.toast.error(e.message); }
  };
  const s = stats.data;
  return (
    <div className="page">
      <PageHeader title="Platform overview" subtitle="Super Admin: manage registered companies, plans and status. Company data stays private - only totals are shown here.">
        {user.isDemo && <button className="btn btn-danger" onClick={async () => { if (await ui.confirm('Reset all demo companies to their original fictional data? You will be logged out.', { danger: true, okLabel: 'Reset demo' })) { try { await api.post('/demo/reset', {}); ui.toast.success('Demo data reset'); logout(); } catch (e) { ui.toast.error(e.message); } } }}><Icon name="refresh" /> Reset demo data</button>}
      </PageHeader>
      {stats.loading && !s ? <Spinner /> : stats.error ? <ErrorBox message={stats.error} onRetry={stats.reload} /> : (
        <>
          <div className="grid grid-4">
            <StatCard label="Companies" value={s.companies} icon="building" /><StatCard label="Active" value={s.active} icon="check" tone="green" /><StatCard label="Suspended" value={s.suspended} icon="shield" tone="red" />
            <StatCard label="Total users" value={s.users} icon="users" tone="blue" /><StatCard label="Projects" value={s.projects} icon="folder" tone="purple" /><StatCard label="Tasks" value={s.tasks} icon="board" tone="amber" />
          </div>
          <div className="grid grid-2 mt"><Card title="Companies by plan"><Donut data={s.byPlan} height={220} /></Card><Card title="New companies per month"><Lines data={s.growth} keys={['companies']} names={['Companies']} height={220} /></Card></div>
        </>
      )}
      <div className="card mt">
        <div className="toolbar"><div className="search-box"><Icon name="search" size={16} /><input className="input" placeholder="Search companies…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" /></div>
          <select className="input input-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="all">Status: All</option><option value="active">Active</option><option value="suspended">Suspended</option></select></div>
        {list.loading && !list.data ? <Spinner /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Company</th><th>Admin</th><th>Plan</th><th>Verified</th><th>Status</th><th>People</th><th>Projects</th><th>Tasks</th><th>Created</th><th className="right">Actions</th></tr></thead>
            <tbody>{list.data.map((c) => (
              <tr key={c._id}><td><div className="strong">{c.name}</div><div className="muted small">{c.industry} · {c.location || '-'} {c.isDemo && <Badge kind="warn">Demo</Badge>}</div></td>
                <td><div>{c.admin?.name || '-'}</div><div className="muted small">{c.admin?.email}</div></td>
                <td><select className="input input-sm" value={c.plan} onChange={(e) => update(c, { plan: e.target.value })} aria-label="Plan">{['Free', 'Pro', 'Enterprise'].map((p) => <option key={p}>{p}</option>)}</select></td>
                <td><button className={`btn btn-sm ${c.verified ? 'btn-outline-success' : ''}`} onClick={() => update(c, { verified: !c.verified })}>{c.verified ? '✓ Verified' : 'Verify'}</button></td>
                <td><Badge>{c.status}</Badge></td><td>{c.employees}</td><td>{c.projects}</td><td>{c.tasks}</td><td>{fmtDate(c.createdAt)}</td>
                <td className="right nowrap"><button className={`btn btn-sm ${c.status === 'active' ? 'btn-outline-danger' : 'btn-outline-success'}`} onClick={() => update(c, { status: c.status === 'active' ? 'suspended' : 'active' })}>{c.status === 'active' ? 'Suspend' : 'Activate'}</button>{!c.isDemo && <button className="icon-btn danger" aria-label="Delete company" onClick={() => remove(c)}><Icon name="trash" /></button>}</td></tr>
            ))}{!list.data.length && <tr><td colSpan={10} className="muted center-pad">No companies found</td></tr>}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
