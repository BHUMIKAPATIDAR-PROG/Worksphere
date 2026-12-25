import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Avatar, Empty, Icon, PageHeader, Spinner } from '../components/ui';
import { useOptions } from '../components/ResourcePage';
import { USERS } from '../options';
import { fmtTime, fmtDate } from '../utils';

const dmRoom = (a, b) => `dm:${[a, b].sort().join(':')}`;

export default function Chat() {
  const { user, socket, online } = useAuth();
  const ui = useUi();
  const [sp, setSp] = useSearchParams();
  const [rooms, setRooms] = useState(null);
  const [room, setRoom] = useState('general');
  const [roomTitle, setRoomTitle] = useState('Company General');
  const [msgs, setMsgs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState('');
  const [unreadMap, setUnreadMap] = useState({});
  const [extraDm, setExtraDm] = useState([]);
  const users = useOptions(USERS);
  const endRef = useRef();
  const roomRef = useRef(room);
  const typingTimer = useRef();
  const lastTyping = useRef(0);
  roomRef.current = room;

  const loadRooms = useCallback(() => api.get('/chat/rooms').then(setRooms).catch((e) => ui.toast.error(e.message)), []); // eslint-disable-line
  useEffect(() => { loadRooms(); }, [loadRooms]);

  // open a direct chat from ?dm=<userId> (employee profile / project team "Message" buttons) or ?room=
  useEffect(() => {
    const dm = sp.get('dm'), r = sp.get('room');
    if (dm && dm !== user._id) { setRoom(dmRoom(user._id, dm)); setExtraDm((x) => (x.includes(dm) ? x : [...x, dm])); setSp({}, { replace: true }); }
    else if (r) { setRoom(r); setSp({}, { replace: true }); }
  }, [sp]); // eslint-disable-line

  // join room + history
  useEffect(() => {
    let alive = true;
    setLoading(true); setTyping('');
    api.get(`/chat/messages?room=${encodeURIComponent(room)}`).then((m) => { if (alive) { setMsgs(m); setLoading(false); } }).catch((e) => { if (alive) { setMsgs([]); setLoading(false); ui.toast.error(e.message); } });
    setUnreadMap((m) => ({ ...m, [room]: 0 }));
    const join = () => socket?.emit('chat:join', room, (r) => { if (!r?.ok) ui.toast.error('Could not join this chat'); });
    join();
    socket?.on('connect', join);
    return () => { alive = false; socket?.off('connect', join); socket?.emit('chat:leave', room); };
  }, [room, socket]); // eslint-disable-line

  // realtime events
  useEffect(() => {
    if (!socket) return undefined;
    const onMsg = (m) => {
      if (m.room === roomRef.current) setMsgs((list) => (list.some((x) => x._id === m._id) ? list : [...list, m]));
      else setUnreadMap((u) => ({ ...u, [m.room]: (u[m.room] || 0) + 1 }));
      if (m.room.startsWith('dm:')) loadRooms();
    };
    const onTyping = ({ room: r, user: u }) => {
      if (r !== roomRef.current) return;
      setTyping(`${u.name} is typing…`);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(''), 2000);
    };
    socket.on('chat:message', onMsg); socket.on('chat:typing', onTyping);
    return () => { socket.off('chat:message', onMsg); socket.off('chat:typing', onTyping); };
  }, [socket, loadRooms]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs.length, loading]);

  // title for active room
  useEffect(() => {
    if (room === 'general') return setRoomTitle('Company General');
    if (room.startsWith('project:')) return setRoomTitle(rooms?.projects.find((p) => p.room === room)?.name || 'Project chat');
    const other = room.split(':').slice(1).find((x) => x !== user._id);
    const u = users.find((x) => x.value === other);
    setRoomTitle(u ? u.label.split(' · ')[0] : rooms?.direct.find((d) => d.room === room)?.user?.name || 'Direct message');
  }, [room, rooms, users, user._id]);

  const send = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText('');
    if (socket?.connected) socket.emit('chat:send', { room, text: t }, (r) => { if (!r?.ok) { ui.toast.error(r?.message || 'Message failed'); setText(t); } });
    else { try { const m = await api.post('/chat/messages', { room, text: t }); setMsgs((l) => [...l, m]); } catch (err) { ui.toast.error(err.message); setText(t); } }
  };
  const onType = (v) => { setText(v); if (socket?.connected && Date.now() - lastTyping.current > 1200) { lastTyping.current = Date.now(); socket.emit('chat:typing', { room }); } };

  const directList = [...(rooms?.direct || []).map((d) => ({ room: d.room, user: d.user }))];
  extraDm.forEach((id) => { const r = dmRoom(user._id, id); if (!directList.some((d) => d.room === r)) { const u = users.find((x) => x.value === id); if (u) directList.push({ room: r, user: { _id: id, name: u.label.split(' · ')[0] } }); } });
  const otherId = room.startsWith('dm:') ? room.split(':').slice(1).find((x) => x !== user._id) : null;
  const Room = ({ r, icon, label, sub, dot }) => (
    <button className={`room ${room === r ? 'active' : ''}`} onClick={() => setRoom(r)}>{icon}<span style={{ flex: 1, minWidth: 0 }}><span className="strong" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>{sub && <span className="small" style={{ opacity: .7 }}>{sub}</span>}</span>{unreadMap[r] > 0 && <span className="bell-badge" style={{ position: 'static' }}>{unreadMap[r]}</span>}</button>
  );

  return (
    <div className="page">
      <PageHeader title="Team chat" subtitle="Real-time messages with your company. Only people in your company can see these chats." />
      <div className="card chat">
        <aside className="chat-side">
          <h5>Company</h5>
          <Room r="general" icon={<span className="co-logo" style={{ background: 'var(--primary)', width: 32, height: 32 }}>#</span>} label="Company General" sub={`${online.length} online`} />
          <h5>Project channels</h5>
          {!rooms ? <Spinner label="" /> : rooms.projects.length ? rooms.projects.map((p) => <Room key={p.room} r={p.room} icon={<span className="co-logo" style={{ background: '#0891b2', width: 32, height: 32, fontSize: 12 }}>{p.code.replace('PRJ-', '')}</span>} label={p.name} />) : <div className="muted small pad">No projects yet</div>}
          <h5>Direct messages</h5>
          {directList.map((d) => <Room key={d.room} r={d.room} icon={<Avatar user={d.user} size={32} online={online.includes(d.user._id)} />} label={d.user.name} />)}
          <select className="input input-sm" style={{ width: '100%', marginTop: 8 }} value="" aria-label="Start a direct message" onChange={(e) => { if (e.target.value) { setExtraDm((x) => [...x, e.target.value]); setRoom(dmRoom(user._id, e.target.value)); } }}>
            <option value="">+ New direct message…</option>{users.filter((u) => u.value !== user._id).map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </aside>
        <section className="chat-main">
          <div className="chat-head"><div className="strong">{roomTitle}</div><div className="muted small">{socket?.connected ? <span style={{ color: 'var(--success)' }}>● Connected</span> : '○ Connecting… messages will be sent via fallback'}{otherId && online.includes(otherId) ? ' · Online' : ''}</div></div>
          <div className="msgs" aria-live="polite">
            {loading ? <Spinner /> : !msgs.length ? <Empty icon="chat" title="No messages yet" text="Say hello 👋" /> : msgs.map((m, i) => {
              const mine = m.sender?._id === user._id;
              const newDay = i === 0 || fmtDate(msgs[i - 1].createdAt) !== fmtDate(m.createdAt);
              return (
                <div key={m._id} style={{ display: 'contents' }}>
                  {newDay && <div className="divider small">{fmtDate(m.createdAt)}</div>}
                  <div className={`msg ${mine ? 'mine' : ''}`}><Avatar user={m.sender} size={32} /><div className="bubble">{!mine && <div className="who">{m.sender?.name}</div>}<div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</div><div className="when">{fmtTime(m.createdAt)}</div></div></div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
          <div className="typing">{typing}</div>
          <form className="composer" onSubmit={send}><input className="input" placeholder="Type a message…" value={text} maxLength={2000} onChange={(e) => onType(e.target.value)} aria-label="Message" /><button className="btn btn-primary" disabled={!text.trim()}><Icon name="send" size={16} /> Send</button></form>
        </section>
      </div>
    </div>
  );
}
