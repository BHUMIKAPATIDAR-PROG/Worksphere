import { Badge, ProgressBar } from './ui';
import { fmtDate } from '../utils';

/** Technology chips (blue) */
export const TechTags = ({ list = [], max = 6 }) => !list.length ? <span className="muted small">-</span> : (
  <div className="tags">
    {list.slice(0, max).map((t) => <span key={t} className="badge badge-info">{t}</span>)}
    {list.length > max && <span className="badge badge-neutral">+{list.length - max}</span>}
  </div>
);

/** Short "work" summary: first few modules/deliverables */
export const WorkList = ({ list = [], max = 3 }) => !list.length ? <span className="muted small">-</span> : (
  <div className="muted small">{list.slice(0, max).join(' · ')}{list.length > max ? ` · +${list.length - max} more` : ''}</div>
);

/** Full project summary card used on dashboards */
export const ProjectSummary = ({ p, onClick }) => (
  <div className="proj-card" onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={(e) => e.key === 'Enter' && onClick?.()}>
    <div className="proj-card-head">
      <div><div className="strong">{p.name}</div><div className="muted small">{p.code}{p.client?.name ? ` · Client: ${p.client.name}` : ''}</div></div>
      <div style={{ display: 'flex', gap: 6 }}><Badge>{p.status}</Badge>{p.priority && <Badge>{p.priority}</Badge>}</div>
    </div>
    {p.topic && <div className="proj-row"><span className="proj-label">Topic</span><span>{p.topic}</span></div>}
    <div className="proj-row"><span className="proj-label">Technology</span><TechTags list={p.technologies} /></div>
    <div className="proj-row"><span className="proj-label">Work</span><WorkList list={p.workScope} /></div>
    <div className="proj-row"><span className="proj-label">Manager</span><span>{p.manager?.name || '-'}</span></div>
    <div className="proj-row"><span className="proj-label">Deadline</span><span>{fmtDate(p.deadline)}</span></div>
    <ProgressBar value={p.progress || 0} />
  </div>
);
