import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Badge, Empty, Icon } from './ui';
import { fmtDate, timeAgo } from '../utils';

const Dot = ({ c }) => <span className="co-logo" style={{ background: c.brandColor, width: 30, height: 30, fontSize: 13 }}>{c.name[0]}</span>;

/** "Explore companies" part of the dashboard: network stats, industries, new + trending companies, public announcements. */
export default function DiscoveryPanel() {
  const [st, setSt] = useState(null);
  const [ann, setAnn] = useState([]);
  const [q, setQ] = useState('');
  const nav = useNavigate();
  useEffect(() => { api.get('/public/stats').then((d) => d?.industries && setSt(d)).catch(() => {}); api.get('/public/announcements').then(setAnn).catch(() => {}); }, []);
  if (!st) return null;
  const max = Math.max(1, ...st.byIndustry.map((i) => i.value));
  const go = (e) => { e.preventDefault(); nav(`/companies?search=${encodeURIComponent(q.trim())}`); };
  return (
    <section className="card discovery" style={{ marginBottom: 18 }}>
      <div className="card-head"><h3>Explore the WorkSphere network</h3>
        <div style={{ display: 'flex', gap: 8 }}><Link to="/companies" className="btn btn-sm">Explore companies</Link><a href="#my-workspace" className="btn btn-sm btn-primary">My workspace ↓</a></div></div>
      <div className="card-body">
        <div className="grid grid-4" style={{ marginBottom: 14 }}>
          {[['Registered companies', st.registered, 'building'], ['Active companies', st.active, 'check'], ['People on platform', st.employees, 'users'], ['Industries', st.industries.length, 'chart']].map(([l, v, i]) => (
            <div key={l} className="stat"><div className="stat-icon tone-indigo"><Icon name={i} /></div><div><div className="stat-value">{v}</div><div className="stat-label">{l}</div></div></div>
          ))}
        </div>
        <form onSubmit={go} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input className="input" placeholder="Search any company - e.g. Infosys, TechNova, MERN Stack companies in Indore" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="disc-grid">
          <div><h4 className="disc-h">Companies by industry</h4>
            <div style={{ display: 'grid', gap: 8 }}>{st.byIndustry.slice(0, 6).map((i) => (
              <Link key={i.name} to={`/companies?search=${encodeURIComponent(i.name)}`} className="ind-bar" style={{ color: 'inherit', textDecoration: 'none' }}><span className="clamp">{i.name}</span><span><i style={{ width: `${(i.value / max) * 100}%` }} /></span><b>{i.value}</b></Link>))}</div></div>
          <div><h4 className="disc-h">Recently joined</h4>
            {!st.recentlyJoined.length ? <Empty icon="building" title="No companies yet" /> : <div className="list">{st.recentlyJoined.map((c) => (
              <Link key={c.slug} to={`/companies?search=${encodeURIComponent(c.name)}`} className="list-item" style={{ color: 'inherit', textDecoration: 'none' }}><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Dot c={c} /><div><div className="strong">{c.name}</div><div className="muted small">{c.industry}</div></div></div><span className="muted small">{timeAgo(c.joined)}</span></Link>))}</div>}</div>
          <div><h4 className="disc-h">Trending profiles</h4>
            {!st.trending.length ? <div className="muted small">Profiles appear here as people view them.</div> : <div className="list">{st.trending.map((c) => (
              <Link key={c.slug} to={`/companies?search=${encodeURIComponent(c.name)}`} className="list-item" style={{ color: 'inherit', textDecoration: 'none' }}><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Dot c={c} /><div><div className="strong">{c.name}</div><div className="muted small">{c.location}</div></div></div><Badge kind="info">{`${c.views} views`}</Badge></Link>))}</div>}</div>
        </div>
        {!!ann.length && (
          <div style={{ marginTop: 16 }}><h4 className="disc-h">Public announcements</h4>
            <div className="list">{ann.slice(0, 4).map((a) => (
              <div key={a._id} className="list-item"><div><div className="strong">{a.title}</div><div className="muted small">{a.company.name} · {fmtDate(a.createdAt)}</div></div><Badge>{a.category}</Badge></div>))}</div></div>
        )}
      </div>
    </section>
  );
}
