import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { api, setToken, getToken } from './api';
import { connectSocket, disconnectSocket } from './socket';

const AuthCtx = createContext(null);
const UiCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);
export const useUi = () => useContext(UiCtx);

/* ---------- Toasts + confirm/prompt dialogs ---------- */
export function UiProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const idRef = useRef(1);
  const push = useCallback((type, message, ms = 4000) => {
    const id = idRef.current++;
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  }, []);
  const toast = {
    success: (m, ms) => push('success', m, ms), error: (m, ms) => push('error', m, ms), info: (m, ms) => push('info', m, ms),
  };
  const confirm = (message, { title = 'Are you sure?', danger = false, okLabel = 'Confirm' } = {}) =>
    new Promise((resolve) => setDialog({ kind: 'confirm', message, title, danger, okLabel, resolve }));
  const prompt = (title, { placeholder = '', required = false, okLabel = 'Submit', multiline = true } = {}) =>
    new Promise((resolve) => setDialog({ kind: 'prompt', title, placeholder, required, okLabel, multiline, resolve, value: '' }));
  const close = (result) => { dialog?.resolve(result); setDialog(null); };
  return (
    <UiCtx.Provider value={{ toast, confirm, prompt }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (<div key={t.id} className={`toast toast-${t.type}`} role="status"><span>{t.message}</span><button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="Dismiss">×</button></div>))}
      </div>
      {dialog && (
        <div className="modal-backdrop" onMouseDown={() => close(dialog.kind === 'confirm' ? false : null)}>
          <div className="modal modal-sm" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-head"><h3>{dialog.title}</h3></div>
            <div className="modal-body">
              {dialog.kind === 'confirm' && <p>{dialog.message}</p>}
              {dialog.kind === 'prompt' && (
                <textarea autoFocus rows={3} className="input" placeholder={dialog.placeholder} value={dialog.value} onChange={(e) => setDialog({ ...dialog, value: e.target.value })} />
              )}
            </div>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => close(dialog.kind === 'confirm' ? false : null)}>Cancel</button>
              <button className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`} disabled={dialog.kind === 'prompt' && dialog.required && !dialog.value.trim()} onClick={() => close(dialog.kind === 'confirm' ? true : dialog.value.trim())}>{dialog.okLabel}</button>
            </div>
          </div>
        </div>
      )}
    </UiCtx.Provider>
  );
}

/* ---------- Auth + realtime ---------- */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const [unread, setUnread] = useState(0);
  const [online, setOnline] = useState([]);
  const [socket, setSocket] = useState(null);
  const ui = useUi();

  const logout = useCallback(() => { setToken(null); disconnectSocket(); setSocket(null); setUser(null); setCompany(null); setUnread(0); }, []);
  const setSession = useCallback(({ token, user: u, company: c }) => { setToken(token); setUser(u); setCompany(c); }, []);

  useEffect(() => {
    if (!getToken()) return;
    api.get('/auth/me').then((r) => { setUser(r.user); setCompany(r.company); }).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { const h = () => logout(); window.addEventListener('ws:unauthorized', h); return () => window.removeEventListener('ws:unauthorized', h); }, [logout]);

  // realtime connection for company users
  useEffect(() => {
    if (!user || !user.companyId) return undefined;
    const s = connectSocket();
    setSocket(s);
    api.get('/notifications?limit=1').then((r) => setUnread(r.unread)).catch(() => {});
    const onNote = (n) => { setUnread((u) => u + 1); ui.toast.info(`🔔 ${n.title}${n.message ? ` - ${n.message}` : ''}`, 5000); };
    s.on('notification', onNote);
    s.on('presence', setOnline);
    return () => { s.off('notification', onNote); s.off('presence', setOnline); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  return <AuthCtx.Provider value={{ user, company, loading, setSession, logout, setUser, setCompany, unread, setUnread, online, socket }}>{children}</AuthCtx.Provider>;
}
