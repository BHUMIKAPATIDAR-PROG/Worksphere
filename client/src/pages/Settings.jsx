import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Avatar, Badge, Card, PageHeader, Spinner } from '../components/ui';

function Profile() {
  const { user, setUser } = useAuth();
  const ui = useUi();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', skills: (user.skills || []).join(', ') });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const u = await api.put('/auth/profile', f); setUser((x) => ({ ...x, ...u })); ui.toast.success('Profile updated'); } catch (err) { ui.toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <Card title="My profile">
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 18 }}><Avatar user={user} size={64} /><div><div className="strong" style={{ fontSize: 18 }}>{user.name}</div><div className="muted">{user.email}</div><div style={{ marginTop: 6, display: 'flex', gap: 6 }}><Badge>{user.role}</Badge>{user.empId && <Badge kind="neutral">{user.empId}</Badge>}</div></div></div>
      <form className="form-grid" onSubmit={save}>
        <div className="form-row"><label>Full name</label><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
        <div className="form-row"><label>Phone</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div className="form-row full"><label>Skills</label><input className="input" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} placeholder="React, Node.js, Figma" /></div>
        <div className="form-row"><label>Email</label><input className="input" value={user.email} disabled /><div className="help">Email, role and designation are managed by your company admin.</div></div>
        <div className="full"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div>
      </form>
    </Card>
  );
}
function Password() {
  const ui = useUi();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState('');
  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (f.newPassword !== f.confirm) return setErr('New passwords do not match');
    try { await api.put('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword }); ui.toast.success('Password changed'); setF({ currentPassword: '', newPassword: '', confirm: '' }); } catch (e2) { setErr(e2.message); }
  };
  return (
    <Card title="Change password"><form className="form-grid" onSubmit={save}>
      <div className="form-row full"><label>Current password</label><input className="input" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} required /></div>
      <div className="form-row"><label>New password</label><input className="input" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} required /></div>
      <div className="form-row"><label>Confirm new password</label><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required /></div>
      {err && <div className="form-error full">{err}</div>}<div className="full"><button className="btn btn-primary">Update password</button></div>
    </form></Card>
  );
}
function CompanySettings() {
  const { company, setCompany } = useAuth();
  const ui = useUi();
  const [f, setF] = useState({ name: company.name, industry: company.industry, location: company.location, website: company.website || '', description: company.description || '', ceoName: company.ceoName || '', foundedYear: company.foundedYear || '', tagline: company.tagline || '', workCulture: company.workCulture || '', coreValues: (company.coreValues || []).join(', '), services: (company.services || []).join(', '), isListed: company.isListed !== false, hqCity: company.headquarters?.city || '', hqState: company.headquarters?.state || '', hqCountry: company.headquarters?.country || '', locations: (company.locations || []).join(', '), technologies: (company.technologies || []).join(', '), workMode: company.workMode || '', benefits: (company.benefits || []).join(', '), leadership: (company.leadership || []).map((l) => `${l.name} - ${l.role}`).join('\n'), milestones: (company.milestones || []).map((m) => `${m.year}: ${m.text}`).join('\n'), careersUrl: company.careersUrl || '', linkedin: company.socialLinks?.linkedin || '', hiring: !!company.hiring, workStart: company.settings.workStart, lateAfter: company.settings.lateAfter, casual: company.settings.leavePolicy.casual, sick: company.settings.leavePolicy.sick, earned: company.settings.leavePolicy.earned });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { const c = await api.put('/company', { name: f.name, industry: f.industry, location: f.location, website: f.website, description: f.description, ceoName: f.ceoName, foundedYear: f.foundedYear, tagline: f.tagline, workCulture: f.workCulture, coreValues: f.coreValues, services: f.services, isListed: f.isListed, headquarters: { city: f.hqCity, state: f.hqState, country: f.hqCountry }, locations: f.locations, technologies: f.technologies, workMode: f.workMode, benefits: f.benefits, leadership: f.leadership, milestones: f.milestones, careersUrl: f.careersUrl, linkedin: f.linkedin, hiring: f.hiring, workStart: f.workStart, lateAfter: f.lateAfter, leavePolicy: { casual: f.casual, sick: f.sick, earned: f.earned } }); setCompany(c); ui.toast.success('Company settings saved'); } catch (e2) { setErr(e2.message); }
  };
  return (
    <Card title="Company settings"><form className="form-grid" onSubmit={save}>
      <div className="form-row"><label>Company name</label><input className="input" value={f.name} onChange={set('name')} required /></div>
      <div className="form-row"><label>Industry</label><input className="input" value={f.industry} onChange={set('industry')} /></div>
      <div className="form-row"><label>Location</label><input className="input" value={f.location} onChange={set('location')} /></div>
      <div className="form-row"><label>Website</label><input className="input" value={f.website} onChange={set('website')} /></div>
      <div className="form-row full"><label>About</label><textarea className="input" rows={2} value={f.description} onChange={set('description')} /></div>
      <div className="form-row"><label>CEO / Founder name</label><input className="input" value={f.ceoName} onChange={set('ceoName')} /></div>
      <div className="form-row"><label>Founded year</label><input className="input" type="number" min="1800" max={new Date().getFullYear()} value={f.foundedYear} onChange={set('foundedYear')} /></div>
      <div className="form-row full"><label>Tagline</label><input className="input" maxLength={140} value={f.tagline} onChange={set('tagline')} /></div>
      <div className="form-row full"><label>What we work on</label><input className="input" value={f.services} onChange={set('services')} /><div className="help">Comma separated, e.g. Web apps, Mobile apps, Cloud</div></div>
      <div className="form-row full"><label>Work culture</label><textarea className="input" rows={3} maxLength={1200} value={f.workCulture} onChange={set('workCulture')} /></div>
      <div className="form-row full"><label>Work ethics &amp; values</label><input className="input" value={f.coreValues} onChange={set('coreValues')} /><div className="help">Comma separated, e.g. Ownership, Transparency</div></div>
      <div className="form-row"><label>HQ city</label><input className="input" value={f.hqCity} onChange={set('hqCity')} /></div>
      <div className="form-row"><label>HQ state</label><input className="input" value={f.hqState} onChange={set('hqState')} /></div>
      <div className="form-row"><label>HQ country</label><input className="input" value={f.hqCountry} onChange={set('hqCountry')} /></div>
      <div className="form-row"><label>Work mode</label><select className="input" value={f.workMode} onChange={set('workMode')}><option value="">Not set</option>{['Remote', 'Hybrid', 'Office'].map((m) => <option key={m}>{m}</option>)}</select></div>
      <div className="form-row full"><label>Other office locations</label><input className="input" value={f.locations} onChange={set('locations')} /><div className="help">Comma separated, e.g. Pune, Bengaluru</div></div>
      <div className="form-row full"><label>Technologies</label><input className="input" value={f.technologies} onChange={set('technologies')} /><div className="help">Comma separated, e.g. MERN Stack, Java, AWS</div></div>
      <div className="form-row full"><label>Benefits</label><input className="input" value={f.benefits} onChange={set('benefits')} /><div className="help">Comma separated, e.g. Health insurance, Learning budget</div></div>
      <div className="form-row full"><label>Leadership team</label><textarea className="input" rows={3} value={f.leadership} onChange={set('leadership')} /><div className="help">One per line: Name - Role</div></div>
      <div className="form-row full"><label>History &amp; milestones</label><textarea className="input" rows={3} value={f.milestones} onChange={set('milestones')} /><div className="help">One per line: 2014: Company founded</div></div>
      <div className="form-row"><label>Careers page URL</label><input className="input" value={f.careersUrl} onChange={set('careersUrl')} placeholder="https://…" /></div>
      <div className="form-row"><label>LinkedIn URL</label><input className="input" value={f.linkedin} onChange={set('linkedin')} placeholder="https://…" /></div>
      <div className="form-row full"><label className="check"><input type="checkbox" checked={f.hiring} onChange={(e) => setF({ ...f, hiring: e.target.checked })} /> We are currently hiring</label></div>
      <div className="form-row full"><label className="check"><input type="checkbox" checked={f.isListed} onChange={(e) => setF({ ...f, isListed: e.target.checked })} /> Show my company in the public directory (only the profile above is public, never projects or people)</label></div>
      <div className="form-row"><label>Office start time</label><input className="input" type="time" value={f.workStart} onChange={set('workStart')} /></div>
      <div className="form-row"><label>Mark late after</label><input className="input" type="time" value={f.lateAfter} onChange={set('lateAfter')} /><div className="help">Check-ins after this time are marked Late.</div></div>
      {[['casual', 'Casual leave / year'], ['sick', 'Sick leave / year'], ['earned', 'Earned leave / year']].map(([k, l]) => <div key={k} className="form-row"><label>{l}</label><input className="input" type="number" min="0" max="60" value={f[k]} onChange={set(k)} /></div>)}
      {err && <div className="form-error full">{err}</div>}<div className="full"><button className="btn btn-primary">Save settings</button></div>
    </form></Card>
  );
}
function PlanBilling() {
  const ui = useUi();
  const { setCompany, company } = useAuth();
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState('');
  const load = () => api.get('/company/plan').then(setD).catch((e) => ui.toast.error(e.message));
  useEffect(() => { load(); }, []);
  const choose = async (plan) => {
    if (!(await ui.confirm(`Switch your workspace to the ${plan} plan? (Billing is simulated - no payment is taken.)`, { title: 'Change plan', okLabel: 'Switch plan' }))) return;
    setBusy(plan);
    try { setD(await api.post('/company/plan', { plan })); setCompany({ ...company, plan }); ui.toast.success(`You are now on the ${plan} plan`); } catch (e) { ui.toast.error(e.message); } finally { setBusy(''); }
  };
  if (!d) return <Spinner />;
  return (
    <Card title="Plan & billing">
      <p className="muted" style={{ marginBottom: 14 }}>Current plan: <b>{d.plan}</b> · {d.employees} active employees{d.limit ? ` of ${d.limit} allowed` : ' (unlimited)'}.</p>
      <div className="grid grid-3">
        {d.plans.map((p) => (
          <div key={p.name} className="proj-card" style={{ cursor: 'default', borderColor: p.name === d.plan ? 'var(--primary)' : undefined }}>
            <div className="strong" style={{ fontSize: 17 }}>{p.name}</div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>{p.price ? `₹${p.price}` : 'Free'}<span className="muted small">{p.price ? ' / month' : ''}</span></div>
            <ul className="work-list">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {p.name === d.plan ? <button className="btn" disabled>Current plan</button> : <button className="btn btn-primary" disabled={!!busy} onClick={() => choose(p.name)}>{busy === p.name ? 'Switching…' : `Switch to ${p.name}`}</button>}
          </div>
        ))}
      </div>
      <div className="info-box small" style={{ marginTop: 14 }}>Employee limits are enforced for real. Payments are simulated in this version - connect Stripe or Razorpay to charge real subscriptions.</div>
    </Card>
  );
}
function DemoTools() {
  const { logout } = useAuth();
  const ui = useUi();
  const reset = async () => {
    if (!(await ui.confirm('This deletes ALL demo data (including anything you added) and restores the original fictional companies. Real registered companies are not touched. You will be logged out.', { title: 'Reset demo data?', danger: true, okLabel: 'Reset demo' }))) return;
    try { await api.post('/demo/reset', {}); ui.toast.success('Demo data reset. Please log in again.'); logout(); } catch (e) { ui.toast.error(e.message); }
  };
  return (
    <Card title="Demo tools"><p className="muted" style={{ marginBottom: 12 }}>You are using a fictional demo workspace shared by all visitors. If the data gets messy you can restore it to the original state.</p><button className="btn btn-danger" onClick={reset}>Reset demo data</button></Card>
  );
}

export default function Settings() {
  const { user, company } = useAuth();
  const [tab, setTab] = useState('profile');
  const tabs = [['profile', 'Profile'], ['password', 'Password'], ...(user.role === 'admin' ? [['company', 'Company'], ['plan', 'Plan & billing']] : []), ...(user.isDemo && ['admin', 'superadmin'].includes(user.role) ? [['demo', 'Demo tools']] : [])];
  return (
    <div className="page" style={{ maxWidth: 900 }}>
      <PageHeader title="Settings" subtitle={company ? company.name : 'Platform administrator'} />
      <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'profile' && <Profile />}{tab === 'password' && <Password />}{tab === 'company' && <CompanySettings />}{tab === 'plan' && <PlanBilling />}{tab === 'demo' && <DemoTools />}
    </div>
  );
}
