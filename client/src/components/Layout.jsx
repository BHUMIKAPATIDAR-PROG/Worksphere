import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context';
import { api } from '../api';
import { Avatar, Badge, Icon, useDebounce, useOutside } from './ui';

const NAV = (role) => {
  if (role === 'superadmin') return [{ title: 'Platform', items: [['/super', 'Platform overview', 'globe'], ['/companies', 'Company directory', 'building'], ['/settings', 'My profile', 'settings']] }];
  const staff = role === 'admin' || role === 'manager';
  return [
    { title: 'Workspace', items: [['/', 'Dashboard', 'dashboard'], ['/tasks', 'Task board', 'board'], ['/projects', 'Projects', 'folder'], staff && ['/clients', 'Clients', 'building']].filter(Boolean) },
    { title: 'People', items: [['/employees', 'Employees', 'users'], ['/departments', 'Departments', 'building'], ['/attendance', 'Attendance', 'clock'], ['/leaves', 'Leaves', 'calendar'], ['/performance', 'Performance', 'award']] },
    { title: 'Collaborate', items: [['/chat', 'Team chat', 'chat'], ['/meetings', 'Meetings', 'calendar'], ['/announcements', 'Announcements', 'megaphone'], ['/documents', 'Documents', 'file']] },
    { title: 'Time & money', items: [['/timesheets', 'Timesheets', 'timer'], ['/expenses', 'Expenses', 'wallet'], ['/helpdesk', 'Help desk', 'shield']] },
    { title: 'Insights', items: [staff && ['/analytics', 'Analytics & reports', 'chart'], ['/activity', 'Activity logs', 'list']].filter(Boolean) },
    { title: 'Account', items: [['/companies', 'Company directory', 'building'], ['/settings', 'Settings', 'settings']] },
  ];
};

function GlobalSearch() {
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 300);
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const nav = useNavigate();
  useOutside(ref, () => setOpen(false));
  useEffect(() => {
    if (dq.trim().length < 2) { setRes(null); return; }
    api.get(`/search?q=${encodeURIComponent(dq.trim())}`).then(setRes).catch(() => setRes(null));
  }, [dq]);
  const go = (path) => { setOpen(false); setQ(''); nav(path); };
  const total = res ? Object.values(res).reduce((s, a) => s + a.length, 0) : 0;
  const groups = res && [
    ['People', res.users.map((u) => ({ id: u._id, label: u.name, sub: `${u.empId} · ${u.designation}`, to: '/employees' }))],
    ['Projects', res.projects.map((p) => ({ id: p._id, label: p.name, sub: `${p.code} · ${p.status}`, to: `/projects/${p._id}` }))],
    ['Tasks', res.tasks.map((t) => ({ id: t._id, label: t.title, sub: t.project?.name, to: t.project ? `/projects/${t.project._id}` : '/tasks' }))],
    ['Documents', res.documents.map((d) => ({ id: d._id, label: d.title, sub: d.category, to: '/documents' }))],
    ['Announcements', res.announcements.map((a) => ({ id: a._id, label: a.title, sub: a.category, to: '/announcements' }))],
  ];
  return (
    <div className="gsearch" ref={ref}>
      <Icon name="search" size={16} />
      <input placeholder="Search people, projects, tasks, documents…" value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} aria-label="Global search" />
      {open && q.trim().length >= 2 && (
        <div className="gsearch-panel">
          {!res ? <div className="muted pad">Searching…</div> : !total ? <div className="muted pad">No results for “{q}”</div> : groups.filter(([, items]) => items.length).map(([name, items]) => (
            <div key={name}><div className="gs-group">{name}</div>{items.map((i) => <button key={i.id} className="gs-item" onClick={() => go(i.to)}><span className="strong">{i.label}</span><span className="muted small">{i.sub}</span></button>)}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Layout({ theme, setTheme }) {
  const { user, company, logout, unread, online } = useAuth();
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const ref = useRef();
  useOutside(ref, () => setMenu(false));
  useEffect(() => setDrawer(false), [loc.pathname]);
  const brand = company?.brandColor || '#4f46e5';
  return (
    <div className="app">
      <aside className={`sidebar ${drawer ? 'open' : ''}`}>
        <div className="brand"><div className="brand-logo"><Icon name="globe" size={20} /></div><div><div className="brand-name">WorkSphere</div><div className="brand-sub">Enterprise management</div></div></div>
        {company && (
          <div className="workspace" style={{ '--ws': brand }}>
            <span className="ws-dot" /><div><div className="strong">{company.name}</div><div className="small muted">{company.isDemo ? 'Demo workspace · fictional data' : `${company.industry} · ${company.plan}`}</div></div>
          </div>
        )}
        <nav aria-label="Main navigation">
          {NAV(user.role).map((g) => g.items.length > 0 && (
            <div key={g.title} className="nav-group"><div className="nav-title">{g.title}</div>
              {g.items.map(([to, label, icon]) => (
                <NavLink key={to + label} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon name={icon} size={17} /><span>{label}</span>{to === '/chat' && online.length > 1 && <span className="nav-pill">{online.length} online</span>}</NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setDrawer(true)} aria-label="Open menu"><Icon name="menu" /></button>
          {user.role !== 'superadmin' ? <GlobalSearch /> : <div style={{ flex: 1 }} />}
          <div className="top-actions">
            {company?.isDemo && <span className="demo-chip" title="All data in this workspace is fictional">DEMO DATA</span>}
            <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode" title="Toggle theme"><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
            {user.role !== 'superadmin' && (
              <button className="icon-btn bell" onClick={() => nav('/notifications')} aria-label={`Notifications (${unread} unread)`}><Icon name="bell" />{unread > 0 && <span className="bell-badge">{unread > 99 ? '99+' : unread}</span>}</button>
            )}
            <div className="profile" ref={ref}>
              <button className="profile-btn" onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu}>
                <Avatar user={user} size={34} /><div className="profile-text"><div className="strong">{user.name}</div><div className="small muted">{user.designation || user.role}</div></div>
              </button>
              {menu && (
                <div className="dropdown" role="menu">
                  <div className="dd-head"><div className="strong">{user.name}</div><div className="small muted">{user.email}</div><div style={{ marginTop: 6 }}><Badge>{user.role}</Badge></div></div>
                  <button role="menuitem" onClick={() => { setMenu(false); nav('/settings'); }}><Icon name="settings" size={16} /> Settings</button>
                  <button role="menuitem" onClick={() => { logout(); nav('/login'); }}><Icon name="logout" size={16} /> Log out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
