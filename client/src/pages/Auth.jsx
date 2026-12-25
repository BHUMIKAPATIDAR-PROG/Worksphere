import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Icon, Spinner } from '../components/ui';
import CompanyDirectory from '../components/CompanyDirectory';

const ROLES = [
  ['employee', 'Employee', 'Tasks, attendance, leave, chat', 'user'],
  ['manager', 'Project Manager', 'Projects, team and approvals', 'board'],
  ['admin', 'Company Admin', 'Full control of your company', 'shield'],
];
const roleLabel = (r) => (ROLES.find((x) => x[0] === r) || [])[1] || r;
const store = {
  get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
};

function Hero({ workspaces }) {
  const [st, setSt] = useState(null);
  useEffect(() => { api.get('/public/stats').then((d) => d?.industries && setSt(d)).catch(() => {}); }, []);
  return (
    <div className="auth-hero">
      <div className="brand"><div className="brand-logo"><Icon name="globe" size={22} /></div><div><div className="brand-name" style={{ fontSize: 22 }}>WorkSphere</div><div className="brand-sub">Enterprise multi-company management platform</div></div></div>
      <h1>One platform. Every company. Completely private.</h1>
      <p>Projects, people, tasks, attendance, leave, chat and analytics - each company in its own isolated workspace.</p>
      {st && (
        <div className="hero-stats">
          <div><b>{st.companies}</b><span>companies added</span></div>
          <div><b>{st.employees}</b><span>people working here</span></div>
          <div><b>{st.industries.length}</b><span>industries</span></div>
        </div>
      )}
      {workspaces.length > 0 && (
        <div className="hero-cos">
          <div className="hero-cos-title">Companies on WorkSphere</div>
          {workspaces.slice(0, 6).map((c) => (
            <div key={c.slug} className="hero-co"><span className="co-logo sm" style={{ background: c.brandColor }}>{c.name[0]}</span><span>{c.name}<small>{[c.industry, c.location].filter(Boolean).join(' · ')}</small></span></div>
          ))}
        </div>
      )}
      <Link to="/companies" className="btn hero-link">Browse all companies - culture, CEO, location →</Link>
    </div>
  );
}

function afterLogin(data, setSession, nav) { setSession(data); nav(data.user.role === 'superadmin' ? '/super' : '/', { replace: true }); }

function SignIn({ workspaces }) {
  const { setSession } = useAuth();
  const nav = useNavigate();
  const [co, setCo] = useState(null);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [other, setOther] = useState(false);   // "my company is not listed" / platform admin

  useEffect(() => {
    const slug = store.get('ws.company'); const r = store.get('ws.role');
    const found = workspaces.find((c) => c.slug === slug);
    if (found) setCo(found);
    if (found && ['admin', 'manager', 'employee'].includes(r)) setRole(r);
  }, [workspaces]);

  const list = workspaces.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8);
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.email || !form.password) return setError('Please enter your email and password');
    setBusy(true);
    try {
      const body = other ? form : { ...form, company: co.slug, role };
      const data = await api.post('/auth/login', body);
      if (!other) { store.set('ws.company', co.slug); store.set('ws.role', role); }
      afterLogin(data, setSession, nav);
    } catch (err) { setError(err.message); setBusy(false); }
  };

  const step = other ? 3 : !co ? 1 : !role ? 2 : 3;
  return (
    <div className="grid">
      {!other && (
        <div className="steps" aria-label="Sign in steps">
          {['Company', 'Position', 'Password'].map((t, i) => <span key={t} className={`step ${step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}`}><b>{step > i + 1 ? '✓' : i + 1}</b>{t}</span>)}
        </div>
      )}
      {step === 1 && (
        <>
          <div className="strong">Choose your company</div>
          <input className="input" placeholder="Search your company…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search company" />
          <div className="co-list">
            {list.map((c) => (
              <button type="button" key={c.slug} className="demo-co" onClick={() => { setCo(c); setRole(''); }}>
                <span className="co-logo" style={{ background: c.brandColor }}>{c.name[0]}</span>
                <span><span className="strong">{c.name}</span><br /><span className="muted small">{[c.industry, c.location].filter(Boolean).join(' · ')}</span></span>
              </button>
            ))}
            {!list.length && <div className="muted small" style={{ padding: 8 }}>No company found{q ? ` for "${q}"` : ''}. Use the link below if your company is not shown.</div>}
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOther(true)}>My company is not listed / Platform admin →</button>
        </>
      )}
      {step === 2 && (
        <>
          <div className="chosen"><span className="co-logo sm" style={{ background: co.brandColor }}>{co.name[0]}</span><b>{co.name}</b><button type="button" className="link-btn" onClick={() => setCo(null)}>Change</button></div>
          <div className="strong">Sign in as</div>
          <div className="role-cards">
            {ROLES.map(([r, l, d, ic]) => (
              <button type="button" key={r} className="role-card" onClick={() => setRole(r)}><Icon name={ic} size={20} /><b>{l}</b><small>{d}</small></button>
            ))}
          </div>
        </>
      )}
      {step === 3 && (
        <form onSubmit={submit} className="grid" noValidate>
          {other ? (
            <div className="chosen"><b>Sign in with your email</b><button type="button" className="link-btn" onClick={() => setOther(false)}>Back</button></div>
          ) : (
            <div className="chosen"><span className="co-logo sm" style={{ background: co.brandColor }}>{co.name[0]}</span><b>{co.name}</b><span className="pill">{roleLabel(role)}</span><button type="button" className="link-btn" onClick={() => setRole('')}>Change</button></div>
          )}
          <div className="form-row"><label htmlFor="email">Work email</label><input id="email" className="input" type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" /></div>
          <div className="form-row"><label htmlFor="pw">Password</label>
            <div style={{ position: 'relative' }}><input id="pw" className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="icon-btn" style={{ position: 'absolute', right: 4, top: 3 }} onClick={() => setShow(!show)} aria-label="Show password"><Icon name="eye" size={16} /></button></div></div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : other ? 'Sign in' : `Sign in as ${roleLabel(role)}`}</button>
          <Link to="/forgot" className="small">Forgot password?</Link>
        </form>
      )}
    </div>
  );
}

function DemoPortal({ demo }) {
  const { setSession } = useAuth();
  const ui = useUi();
  const nav = useNavigate();
  const [co, setCo] = useState(demo.companies[0]?.slug);
  const [role, setRole] = useState('admin');
  const [busy, setBusy] = useState(false);
  const enter = async (r = role, slug = co) => {
    setBusy(true);
    try { afterLogin(await api.post('/auth/demo-login', { company: slug, role: r }), setSession, nav); } catch (e) { ui.toast.error(e.message); setBusy(false); }
  };
  const selected = demo.companies.find((c) => c.slug === co);
  const acct = selected?.accounts.find((a) => a.role === role);
  return (
    <div className="grid">
      <div className="notice">Just looking around? These are <b>fictional demo companies</b>. No sign up needed.</div>
      <div className="demo-grid">
        {demo.companies.map((c) => (
          <button type="button" key={c.slug} className={`demo-co ${co === c.slug ? 'sel' : ''}`} onClick={() => setCo(c.slug)}>
            <span className="co-logo" style={{ background: c.brandColor }}>{c.name[0]}</span>
            <span><span className="strong">{c.name}</span><br /><span className="muted small">{c.industry} · {c.location}</span></span>
          </button>
        ))}
      </div>
      <div className="role-row">{ROLES.slice().reverse().map(([r, l]) => <button type="button" key={r} className={`btn ${role === r ? 'btn-primary' : ''}`} onClick={() => setRole(r)}>{l}</button>)}</div>
      <button className="btn btn-primary btn-block" disabled={busy || !selected} onClick={() => enter()}>{busy ? 'Opening…' : `Try demo as ${roleLabel(role)}`}</button>
      {acct && <div className="info-box small">Manual login: <b>{acct.email}</b> / <b>{demo.password}</b></div>}
      {demo.superAdmin && <button type="button" className="btn btn-sm btn-ghost" onClick={() => enter('superadmin', null)}>Open Platform Super Admin panel</button>}
    </div>
  );
}

export function RegisterForm() {
  const { setSession } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ companyName: '', industry: 'IT Services', location: '', name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!f.companyName.trim() || !f.name.trim() || !f.email.trim()) return setError('Company name, your name and email are required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setError('Please enter a valid email address');
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) return setError('Password must be at least 8 characters and include a letter and a number');
    if (f.password !== f.confirm) return setError('Passwords do not match');
    setBusy(true);
    try { afterLogin(await api.post('/auth/register', f), setSession, nav); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="form-grid" noValidate>
      <div className="form-row full"><label>Company name *</label><input className="input" value={f.companyName} onChange={set('companyName')} /></div>
      <div className="form-row"><label>Industry</label><select className="input" value={f.industry} onChange={set('industry')}>{['IT Services', 'Software Development', 'Digital Marketing', 'Consulting', 'Education', 'Healthcare', 'Finance', 'Other'].map((i) => <option key={i}>{i}</option>)}</select></div>
      <div className="form-row"><label>Location</label><input className="input" value={f.location} onChange={set('location')} placeholder="City, Country" /></div>
      <div className="form-row"><label>Your name *</label><input className="input" value={f.name} onChange={set('name')} /></div>
      <div className="form-row"><label>Work email *</label><input className="input" type="email" value={f.email} onChange={set('email')} /></div>
      <div className="form-row"><label>Password *</label><input className="input" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></div>
      <div className="form-row"><label>Confirm password *</label><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></div>
      {error && <div className="form-error full" role="alert">{error}</div>}
      <button className="btn btn-primary btn-block full" disabled={busy}>{busy ? 'Creating workspace…' : 'Create my company workspace'}</button>
      <div className="small muted full">You become the Company Admin and can add your team afterwards.</div>
    </form>
  );
}

function Front({ initial }) {
  const [tab, setTab] = useState(initial);
  const [workspaces, setWorkspaces] = useState([]);
  const [demo, setDemo] = useState(null);
  useEffect(() => {
    api.get('/public/workspaces').then((d) => Array.isArray(d) && setWorkspaces(d)).catch(() => {});
    api.get('/demo/companies').then((d) => d?.demoMode && d.companies?.length && setDemo(d)).catch(() => {});
  }, []);
  const title = { signin: ['Sign in to your workspace', 'Pick your company and your position.'], register: ['Add your company', 'Create a private workspace in a minute. You become the Company Admin.'], demo: ['Try the demo', 'Explore with fictional data. Nothing to set up.'] }[tab];
  return (
    <div className="auth"><Hero workspaces={workspaces} />
      <div className="auth-panel"><div className="auth-box">
        <div className="tabs">
          <button className={`tab ${tab === 'signin' ? 'active' : ''}`} onClick={() => setTab('signin')}>Sign in</button>
          <button className={`tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Add your company</button>
          {demo && <button className={`tab ${tab === 'demo' ? 'active' : ''}`} onClick={() => setTab('demo')}>Try demo</button>}
        </div>
        <div><h1>{title[0]}</h1><p className="muted">{title[1]}</p></div>
        {tab === 'signin' && <SignIn workspaces={workspaces} />}
        {tab === 'register' && <RegisterForm />}
        {tab === 'demo' && demo && <DemoPortal demo={demo} />}
      </div></div>
    </div>
  );
}

export const Login = () => <Front initial="signin" />;
export const Register = () => <Front initial="register" />;

const Shell = ({ children }) => <div className="auth"><div className="auth-panel" style={{ flex: 1 }}><div className="auth-box">{children}</div></div></div>;

export function Forgot() {
  const [email, setEmail] = useState('');
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const submit = async (e) => { e.preventDefault(); setError(''); try { setRes(await api.post('/auth/forgot-password', { email })); } catch (err) { setError(err.message); } };
  return (
    <Shell>
      <div><h1>Forgot your password?</h1><p className="muted">Enter your work email and we will generate a reset link.</p></div>
      {res ? (
        <div className="grid"><div className="info-box">{res.message}</div>
          {res.devResetToken && <div className="notice">Email sending is not configured on this server, so the reset link is shown here: <Link to={`/reset?token=${res.devResetToken}`}>Open reset page</Link></div>}</div>
      ) : (
        <form onSubmit={submit} className="grid"><input className="input" type="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />{error && <div className="form-error">{error}</div>}<button className="btn btn-primary btn-block">Send reset link</button></form>
      )}
      <Link to="/login">← Back to sign in</Link>
    </Shell>
  );
}

export function Reset() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const ui = useUi();
  const [pw, setPw] = useState(''); const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setError('');
    try { await api.post('/auth/reset-password', { token: sp.get('token'), password: pw }); ui.toast.success('Password updated. Please sign in.'); nav('/login'); } catch (err) { setError(err.message); }
  };
  return (
    <Shell>
      <div><h1>Set a new password</h1><p className="muted">At least 8 characters with a letter and a number.</p></div>
      <form onSubmit={submit} className="grid"><input className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" />{error && <div className="form-error">{error}</div>}<button className="btn btn-primary btn-block">Update password</button></form>
    </Shell>
  );
}

export function PublicCompanies() {
  return (
    <div className="public-page">
      <div className="public-bar">
        <Link to="/login" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}><div className="brand-logo"><Icon name="globe" size={20} /></div><div className="brand-name" style={{ fontSize: 20, color: "var(--text)" }}>WorkSphere</div></Link>
        <div style={{ display: 'flex', gap: 8 }}><Link to="/login" className="btn">Sign in</Link><Link to="/register" className="btn btn-primary">Register your company</Link></div>
      </div>
      <div className="public-body">
        <h1 style={{ fontSize: 28, marginBottom: 4 }}>Companies on WorkSphere</h1>
        <p className="muted" style={{ marginBottom: 18 }}>Discover who uses the platform - when they were founded, who leads them, where they are based and how they work. Only public company information is shown; projects and internal data stay private.</p>
        <CompanyDirectory />
      </div>
    </div>
  );
}
