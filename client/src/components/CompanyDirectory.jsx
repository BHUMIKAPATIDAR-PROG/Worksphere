import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Badge, Empty, ErrorBox, Icon, Modal, Pagination, Spinner, useDebounce } from './ui';
import { fmtDate } from '../utils';

const SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001+'];
const EXAMPLES = ['MERN Stack companies in Indore', 'Digital marketing Pune', 'IT Services hiring', 'Infosys', 'TechNova Solutions'];
const EMPTY = { verified: false, search: '', industry: '', location: '', size: '', workMode: '', technology: '', service: '', foundedFrom: '', foundedTo: '', hiring: false };

const Logo = ({ c, size = 44 }) => <span className="co-logo" style={{ background: c.brandColor, width: size, height: size, fontSize: size / 2.2 }}>{c.name[0]}</span>;
const Chips = ({ list = [], kind = 'info' }) => list?.length ? <div className="tags">{list.map((x) => <span key={x} className={`badge badge-${kind}`}>{x}</span>)}</div> : <span className="muted">Not provided</span>;
const Link2 = ({ href, children }) => href ? <a href={href} target="_blank" rel="noopener noreferrer">{children || href}</a> : <span className="muted">Not provided</span>;
const place = (c) => [c.headquarters?.city, c.headquarters?.state, c.headquarters?.country].filter(Boolean).join(', ') || c.location || '-';

const Stars = ({ value = 0, size = 14 }) => <span className="stars" aria-label={`${value} out of 5`} style={{ fontSize: size }}>{[1, 2, 3, 4, 5].map((n) => <span key={n} style={{ color: n <= Math.round(value) ? '#f59e0b' : 'var(--border)' }}>★</span>)}</span>;

function Reviews({ slug }) {
  const { user } = useAuth();
  const ui = useUi();
  const [d, setD] = useState(null);
  const [mine, setMine] = useState(null);
  const [form, setForm] = useState({ rating: 5, title: '', text: '' });
  const [open, setOpen] = useState(false);
  const load = () => api.get(`/public/companies/${slug}/reviews`).then(setD).catch(() => setD({ avg: 0, count: 0, breakdown: [], data: [] }));
  useEffect(() => { load(); }, [slug]);
  useEffect(() => {
    if (!user || user.role === 'superadmin') return;
    api.get(`/reviews/${slug}/mine`).then((r) => { setMine(r); if (r.review) setForm({ rating: r.review.rating, title: r.review.title, text: r.review.text || '' }); }).catch(() => {});
  }, [slug, user]);
  const save = async (e) => {
    e.preventDefault();
    try { await api.put(`/reviews/${slug}`, form); ui.toast.success('Review saved'); setOpen(false); load(); setMine({ ...mine, review: { ...form } }); } catch (err) { ui.toast.error(err.message); }
  };
  const del = async () => { try { await api.del(`/reviews/${slug}`); ui.toast.success('Review deleted'); setMine({ ...mine, review: null }); setForm({ rating: 5, title: '', text: '' }); load(); } catch (err) { ui.toast.error(err.message); } };
  if (!d) return null;
  return (
    <section style={{ marginTop: 20 }}>
      <h4 className="disc-h">Reviews</h4>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <div><div style={{ fontSize: 28, fontWeight: 700 }}>{d.count ? d.avg.toFixed(1) : '-'}</div><Stars value={d.avg} size={16} /><div className="muted small">{d.count} {d.count === 1 ? 'review' : 'reviews'}</div></div>
        <div style={{ flex: 1, minWidth: 180 }}>{d.breakdown.map((b) => <div key={b.stars} className="ind-bar" style={{ gridTemplateColumns: '28px 1fr 24px' }}><span>{b.stars}★</span><span><i style={{ width: `${d.count ? (b.count / d.count) * 100 : 0}%`, background: '#f59e0b' }} /></span><span className="muted small">{b.count}</span></div>)}</div>
        <div>{!user ? <span className="muted small">Sign in to write a review</span> : user.role === 'superadmin' ? null : mine?.own ? <span className="muted small">You cannot review your own company</span> : <button className="btn btn-sm btn-primary" onClick={() => setOpen(!open)}>{mine?.review ? 'Edit my review' : 'Write a review'}</button>}</div>
      </div>
      {open && (
        <form onSubmit={save} className="card" style={{ padding: 14, marginBottom: 12, display: 'grid', gap: 10 }}>
          <div>{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className="icon-btn" aria-label={`${n} stars`} onClick={() => setForm({ ...form, rating: n })} style={{ fontSize: 22, color: n <= form.rating ? '#f59e0b' : 'var(--border)' }}>★</button>)}</div>
          <input className="input" placeholder="Review title" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea className="input" rows={3} maxLength={1500} placeholder="Share your honest, respectful experience (no personal details)" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary btn-sm">Save review</button>{mine?.review && <button type="button" className="btn btn-sm btn-outline-danger" onClick={del}>Delete my review</button>}</div>
        </form>
      )}
      {!d.data.length ? <div className="muted small">No reviews yet.</div> : <div className="list">{d.data.map((r) => (
        <div key={r.id} className="list-item" style={{ alignItems: 'flex-start' }}><div><Stars value={r.rating} /> <span className="strong">{r.title}</span>{r.text && <div className="small" style={{ marginTop: 4 }}>{r.text}</div>}<div className="muted small" style={{ marginTop: 4 }}>{r.authorName}{r.authorCompany ? `, ${r.authorCompany}` : ''} · {fmtDate(r.createdAt)}</div></div></div>))}</div>}
      <div className="muted small" style={{ marginTop: 8 }}>Reviews are personal opinions of signed-in WorkSphere users and are moderated by the platform team.</div>
    </section>
  );
}

function Profile({ slug, onClose }) {
  const [c, setC] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get(`/public/companies/${slug}`).then(setC).catch((e) => setErr(e.message)); }, [slug]);
  return (
    <Modal title="Company profile" size="modal-xl" onClose={onClose}>
      {err ? <ErrorBox message={err} /> : !c ? <Spinner /> : (
        <>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
            <Logo c={c} size={64} />
            <div style={{ flex: 1, minWidth: 200 }}><h3 style={{ fontSize: 22 }}>{c.name}</h3>{c.tagline && <div className="muted">{c.tagline}</div>}
              <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Badge kind="info">{c.industry}</Badge>
                {c.kind === 'workspace' ? <Badge kind="success">WorkSphere workspace</Badge> : <Badge kind="neutral">Public profile</Badge>}
                {c.verified && <Badge kind="success">✓ Verified</Badge>}
                {c.isDemo && <Badge kind="warn">Fictional demo company</Badge>}
                {c.hiring && <Badge kind="success">Hiring</Badge>}
              </div></div>
          </div>
          <div className="profile-grid">
            <section><h4>Basic details</h4><dl className="kv">
              <dt>About</dt><dd>{c.description || '-'}</dd><dt>Founded</dt><dd>{c.foundedYear || '-'}</dd><dt>CEO</dt><dd>{c.ceoName || '-'}</dd>
              <dt>Industry</dt><dd>{c.industry}</dd><dt>Headquarters</dt><dd>{place(c)}</dd>
              <dt>Other locations</dt><dd><Chips list={c.locations} kind="neutral" /></dd>
              <dt>Company size</dt><dd>{c.sizeRange || '-'} employees{c.employees != null ? ` (${c.employees} on WorkSphere)` : ''}</dd>
              <dt>Work mode</dt><dd>{c.workMode || 'Not provided'}</dd>
            </dl></section>
            <section><h4>What they do</h4><dl className="kv">
              <dt>Services</dt><dd><Chips list={c.services} /></dd><dt>Technologies</dt><dd><Chips list={c.technologies} kind="purple" /></dd>
              <dt>Work culture</dt><dd>{c.workCulture || <span className="muted">Not provided</span>}</dd>
              <dt>Work ethics &amp; values</dt><dd><Chips list={c.coreValues} kind="success" /></dd>
              <dt>Benefits</dt><dd><Chips list={c.benefits} kind="success" /></dd>
            </dl></section>
            <section><h4>Leadership</h4>{c.leadership?.length ? <div className="list">{c.leadership.map((l) => <div key={l.name} className="list-item"><div><div className="strong">{l.name}</div><div className="muted small">{l.role}</div></div></div>)}</div> : <span className="muted">Not provided</span>}</section>
            <section><h4>History &amp; milestones</h4>{c.milestones?.length ? <ul className="timeline">{[...c.milestones].sort((a, b) => a.year - b.year).map((m) => <li key={`${m.year}${m.text}`}><b>{m.year}</b> {m.text}</li>)}</ul> : <span className="muted">Not provided</span>}</section>
            <section><h4>Careers &amp; links</h4><dl className="kv">
              <dt>Careers</dt><dd><Link2 href={c.careersUrl}>Careers page ↗</Link2></dd><dt>Website</dt><dd><Link2 href={c.website} /></dd>
              <dt>LinkedIn</dt><dd><Link2 href={c.socialLinks?.linkedin}>LinkedIn page ↗</Link2></dd>
              {c.kind === 'workspace' && <><dt>On WorkSphere since</dt><dd>{fmtDate(c.onPlatformSince)}</dd></>}
            </dl></section>
            {!!c.announcements?.length && <section><h4>Public announcements</h4><div className="list">{c.announcements.map((a) => <div key={a._id} className="list-item"><div className="strong">{a.title}</div><span className="muted small">{fmtDate(a.createdAt)}</span></div>)}</div></section>}
          </div>
          <Reviews slug={c.slug} />
          <div className="info-box small" style={{ marginTop: 14 }}><Icon name="shield" size={14} /> {c.kind === 'workspace' ? 'Only public company information is shown. Projects, clients, employees and every internal record stay private to that company.' : 'Public information only. Leadership and figures are as of mid-2026 and may change - please verify on the official website.'}</div>
        </>
      )}
    </Modal>
  );
}

/** Public company directory with search + filters. Works logged-out (login page) and inside the app. */
export default function CompanyDirectory() {
  const [sp] = useSearchParams();
  const [stats, setStats] = useState(null);
  const [f, setF] = useState({ ...EMPTY, search: sp.get('search') || '' });
  const [page, setPage] = useState(1);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(null);
  const [more, setMore] = useState(false);
  const df = useDebounce(f, 300);
  useEffect(() => { api.get('/public/stats').then(setStats).catch(() => {}); }, []);
  useEffect(() => { setPage(1); }, [df]);
  useEffect(() => {
    let live = true;
    setErr('');
    const p = new URLSearchParams({ page, limit: 9 });
    Object.entries(df).forEach(([k, v]) => { if (v) p.set(k, v === true ? 'true' : v); });
    api.get(`/public/companies?${p}`).then((d) => live && setRes(d)).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [df, page]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const active = JSON.stringify(f) !== JSON.stringify(EMPTY);
  return (
    <div>
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        {[['Companies on WorkSphere', stats?.companies, 'building'], ['People on the platform', stats?.employees, 'users'], ['Public profiles listed', stats?.listed, 'globe'], ['Industries', stats?.industries?.length, 'chart']].map(([l, v, i]) => (
          <div key={l} className="stat"><div className="stat-icon tone-indigo"><Icon name={i} /></div><div><div className="stat-value">{v ?? '…'}</div><div className="stat-label">{l}</div></div></div>
        ))}
      </div>
      <div className="card" style={{ padding: 14, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input className="input" style={{ flex: 1, minWidth: 220 }} placeholder="Search: company, CEO, city, technology, service… e.g. MERN Stack companies in Indore" value={f.search} onChange={set('search')} aria-label="Search companies" />
          <select className="input" style={{ width: 180 }} value={f.industry} onChange={set('industry')} aria-label="Industry"><option value="">All industries</option>{(stats?.industries || []).map((i) => <option key={i}>{i}</option>)}</select>
          <button className="btn" onClick={() => setMore(!more)}>{more ? 'Fewer filters' : 'More filters'}</button>
          {active && <button className="btn btn-ghost" onClick={() => setF(EMPTY)}>Clear</button>}
        </div>
        {more && (
          <div className="filter-grid">
            <input className="input" placeholder="Location (city / state / country)" value={f.location} onChange={set('location')} aria-label="Location" />
            <select className="input" value={f.size} onChange={set('size')} aria-label="Company size"><option value="">Any company size</option>{SIZES.map((s) => <option key={s} value={s}>{s} employees</option>)}</select>
            <select className="input" value={f.workMode} onChange={set('workMode')} aria-label="Work mode"><option value="">Any work mode</option>{['Remote', 'Hybrid', 'Office'].map((s) => <option key={s}>{s}</option>)}</select>
            <input className="input" placeholder="Technology (React, Java, AWS…)" value={f.technology} onChange={set('technology')} aria-label="Technology" />
            <input className="input" placeholder="Service (Mobile apps, SEO…)" value={f.service} onChange={set('service')} aria-label="Service" />
            <input className="input" type="number" placeholder="Founded from (year)" value={f.foundedFrom} onChange={set('foundedFrom')} aria-label="Founded from" />
            <input className="input" type="number" placeholder="Founded to (year)" value={f.foundedTo} onChange={set('foundedTo')} aria-label="Founded to" />
            <label className="check"><input type="checkbox" checked={f.hiring} onChange={set('hiring')} /> Currently hiring</label>
            <label className="check"><input type="checkbox" checked={f.verified} onChange={set('verified')} /> Verified companies only</label>
          </div>
        )}
        <div className="tags" style={{ marginTop: 10 }}><span className="muted small">Try:</span>{EXAMPLES.map((x) => <button key={x} className="chip-btn" onClick={() => setF({ ...EMPTY, search: x })}>{x}</button>)}</div>
      </div>
      {err ? <ErrorBox message={err} /> : !res ? <Spinner /> : !res.data.length ? <Empty icon="building" title="No companies found" text="Try a different search or clear the filters." /> : (
        <>
          <p className="muted small" style={{ marginBottom: 10 }}>{res.total} {res.total === 1 ? 'company' : 'companies'} found</p>
          <div className="proj-grid">
            {res.data.map((c) => (
              <div key={c.slug} className="proj-card" role="button" tabIndex={0} onClick={() => setOpen(c.slug)} onKeyDown={(e) => e.key === 'Enter' && setOpen(c.slug)}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Logo c={c} /><div style={{ flex: 1 }}><div className="strong">{c.name} {c.verified && <span title="Verified company" style={{ color: 'var(--success)' }}>✓</span>}</div><div className="muted small">{c.industry}</div></div>{c.hiring && <Badge kind="success">Hiring</Badge>}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Stars value={c.rating?.avg} /><span className="muted small">{c.rating?.count ? `${c.rating.avg.toFixed(1)} (${c.rating.count})` : 'No reviews yet'}</span></div>
                {c.tagline && <div className="small">{c.tagline}</div>}
                <div className="proj-row"><span className="proj-label">Based in</span><span>{place(c)}</span></div>
                <div className="proj-row"><span className="proj-label">Founded</span><span>{c.foundedYear || '-'} · {c.sizeRange || '-'} staff</span></div>
                <div className="proj-row"><span className="proj-label">CEO</span><span>{c.ceoName || '-'}</span></div>
                <div className="proj-row"><span className="proj-label">Work mode</span><span>{c.workMode || '-'}</span></div>
                <div className="proj-row"><span className="proj-label">Tech</span><div className="tags">{(c.technologies || []).slice(0, 4).map((t) => <span key={t} className="badge badge-purple">{t}</span>)}</div></div>
                <div className="muted small">{c.kind === 'workspace' ? 'WorkSphere workspace' : 'Public profile'}{c.isDemo ? ' · demo' : ''}</div>
              </div>
            ))}
          </div>
          {res.pages > 1 && <div style={{ marginTop: 14 }}><Pagination page={res.page} pages={res.pages} total={res.total} limit={9} onPage={setPage} /></div>}
        </>
      )}
      {open && <Profile slug={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
