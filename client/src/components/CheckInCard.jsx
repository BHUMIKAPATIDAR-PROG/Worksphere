import { useEffect, useState } from 'react';
import { api } from '../api';
import { useUi } from '../context';
import { Badge, Card, Icon } from './ui';
import { fmtTime } from '../utils';

/** Daily check-in / check-out with a live clock. Everything is saved through the API. */
export default function CheckInCard({ onChange }) {
  const ui = useUi();
  const [now, setNow] = useState(new Date());
  const [rec, setRec] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const load = () => api.get('/attendance/today').then((r) => setRec(r.record)).catch(() => setRec(null));
  useEffect(() => { load(); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const act = async (kind) => {
    setBusy(true);
    try { const r = await api.post(`/attendance/${kind}`); setRec(r); ui.toast.success(kind === 'check-in' ? `Checked in at ${fmtTime(r.checkIn)}${r.status === 'Late' ? ' (marked late)' : ''}` : `Checked out. You worked ${r.workHours} hours`); onChange?.(); }
    catch (e) { ui.toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <Card title="Today's attendance">
      <div className="clock-card" style={{ padding: 8 }}>
        <div className="clock">{now.toLocaleTimeString('en-IN', { hour12: true })}</div>
        <div className="muted" style={{ marginBottom: 14 }}>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        {rec === undefined ? <div className="muted">Loading…</div> : !rec ? (
          <button className="btn btn-primary" disabled={busy} onClick={() => act('check-in')}><Icon name="clock" /> Check in</button>
        ) : !rec.checkOut ? (
          <div className="grid" style={{ justifyItems: 'center', gap: 10 }}>
            <div>Checked in at <b>{fmtTime(rec.checkIn)}</b> <Badge>{rec.status}</Badge></div>
            <button className="btn btn-danger" disabled={busy} onClick={() => act('check-out')}><Icon name="logout" /> Check out</button>
          </div>
        ) : (
          <div className="grid" style={{ justifyItems: 'center', gap: 6 }}>
            <Badge>{rec.status}</Badge>
            <div>In <b>{fmtTime(rec.checkIn)}</b> · Out <b>{fmtTime(rec.checkOut)}</b> · <b>{rec.workHours} h</b></div>
            <div className="muted small">You are done for today. See you tomorrow!</div>
          </div>
        )}
      </div>
    </Card>
  );
}
