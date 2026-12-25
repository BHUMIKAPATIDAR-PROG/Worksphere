import { useEffect, useRef, useState } from 'react';
import { initials, tone } from '../utils';

const ICONS = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  building: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M9 13h1M9 17h1M14 9h1M14 13h1M14 17h1',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  board: 'M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  calendar: 'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1zM19 8a5 5 0 0 1 0 8',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',
  chart: 'M3 3v18h18M7 15l4-5 4 3 5-7',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.2 13.9 7 23l5-3 5 3-1.2-9.1',
  timer: 'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  wallet: 'M20 12V8H6a2 2 0 0 1 0-4h12v4M4 6v12a2 2 0 0 0 2 2h14v-4M18 12a2 2 0 0 0 0 4h4v-4z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  plus: 'M12 5v14M5 12h14',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  check: 'M20 6 9 17l-5-5',
  x: 'M18 6 6 18M6 6l12 12',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  menu: 'M3 6h18M3 12h18M3 18h18',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  pin: 'M12 17v5M9 3h6l-1 7 3 3v2H7v-2l3-3z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  paperclip: 'M21 11l-9 9a5 5 0 0 1-7-7l9-9a3 3 0 0 1 4 4l-9 9a1 1 0 0 1-2-2l8-8',
  filter: 'M22 3H2l8 9.5V19l4 2v-8.5z',
};
export const Icon = ({ name, size = 18, className = '' }) => (
  <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name] || ICONS.list} /></svg>
);

export const Avatar = ({ user, size = 32, online }) => {
  if (!user) return <span className="avatar" style={{ width: size, height: size, background: '#94a3b8' }}>?</span>;
  return (
    <span className="avatar-wrap" title={user.name}>
      <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: user.avatarColor || '#4f46e5' }}>{initials(user.name)}</span>
      {online !== undefined && <span className={`dot ${online ? 'dot-on' : ''}`} />}
    </span>
  );
};
export const UserCell = ({ user, sub, online }) => user ? (
  <div className="user-cell"><Avatar user={user} online={online} /><div><div className="strong">{user.name}</div><div className="muted small">{sub === undefined ? user.designation || user.empId : sub}</div></div></div>
) : <span className="muted">Unassigned</span>;
export const AvatarStack = ({ users = [], max = 4 }) => (
  <div className="avatar-stack">{users.slice(0, max).map((u) => <Avatar key={u._id} user={u} size={26} />)}{users.length > max && <span className="avatar more" style={{ width: 26, height: 26 }}>+{users.length - max}</span>}</div>
);
export const Badge = ({ children, kind }) => <span className={`badge badge-${kind || tone(children)}`}>{String(children).replace('_', ' ')}</span>;
export const Spinner = ({ label = 'Loading…' }) => <div className="center-pad"><div className="spinner" /><span className="muted">{label}</span></div>;
export const Empty = ({ icon = 'folder', title = 'Nothing here yet', text, children }) => (
  <div className="empty"><div className="empty-icon"><Icon name={icon} size={28} /></div><h4>{title}</h4>{text && <p className="muted">{text}</p>}{children}</div>
);
export const ErrorBox = ({ message, onRetry }) => (
  <div className="error-box"><strong>Something went wrong</strong><p>{message}</p>{onRetry && <button className="btn btn-sm" onClick={onRetry}>Try again</button>}</div>
);
export const ProgressBar = ({ value = 0, tone: t }) => (
  <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className={`progress-bar ${t || (value >= 100 ? 'ok' : '')}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /><span>{value}%</span></div>
);
export const StatCard = ({ label, value, icon = 'chart', tone: t = 'indigo', hint, onClick }) => (
  <div className={`stat ${onClick ? 'clickable' : ''}`} onClick={onClick}>
    <div className={`stat-icon tone-${t}`}><Icon name={icon} /></div>
    <div><div className="stat-value">{value}</div><div className="stat-label">{label}</div>{hint && <div className="stat-hint">{hint}</div>}</div>
  </div>
);
export const PageHeader = ({ title, subtitle, children }) => (
  <div className="page-head"><div><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div><div className="page-actions">{children}</div></div>
);
export const Card = ({ title, action, children, className = '' }) => (
  <section className={`card ${className}`}>{(title || action) && <div className="card-head"><h3>{title}</h3>{action}</div>}<div className="card-body">{children}</div></section>
);

export function Modal({ title, onClose, children, footer, size = '' }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${size}`} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Pagination({ page, pages, total, limit = 10, onPage }) {
  if (!total) return null;
  const from = (page - 1) * limit + 1, to = Math.min(page * limit, total);
  const nums = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
  return (
    <div className="pagination">
      <span className="muted small">Showing {from}-{to} of {total}</span>
      <div className="pager">
        <button className="btn btn-sm btn-ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        {nums.map((n) => <button key={n} className={`btn btn-sm ${n === page ? 'btn-primary' : 'btn-ghost'}`} onClick={() => onPage(n)}>{n}</button>)}
        <button className="btn btn-sm btn-ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export const useDebounce = (value, ms = 350) => {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
};

/** tiny data-loading hook: { data, loading, error, reload } */
export function useFetch(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const alive = useRef(true);
  const run = () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => alive.current && setState({ data, loading: false, error: null })).catch((e) => alive.current && setState({ data: null, loading: false, error: e.message }));
  };
  useEffect(() => { alive.current = true; run(); return () => { alive.current = false; }; /* eslint-disable-next-line */ }, deps);
  return { ...state, reload: run };
}

/** Click outside helper for dropdowns */
export function useOutside(ref, cb) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, cb]);
}
