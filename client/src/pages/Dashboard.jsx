import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context';
import { Avatar, AvatarStack, Icon, Badge, Card, Empty, ErrorBox, PageHeader, ProgressBar, Spinner, StatCard, UserCell, useFetch } from '../components/ui';
import { Bars, Donut } from '../components/charts';
import CheckInCard from '../components/CheckInCard';
import DetailModal from '../components/DetailModal';
import DiscoveryPanel from '../components/DiscoveryPanel';
import { ProjectSummary, TechTags } from '../components/ProjectInfo';
import { fmtDate, fmtDateTime, fmtTime, isOverdue, timeAgo } from '../utils';

const Meetings = ({ list }) => !list.length ? <Empty icon="calendar" title="No upcoming meetings" /> : (
  <div className="list">{list.map((m) => (
    <div key={m._id} className="list-item"><div><div className="strong">{m.title}</div><div className="muted small">{fmtDateTime(m.start)} · {m.location}</div></div><UserCell user={m.organizer} sub="" /></div>
  ))}</div>
);
const Announcements = ({ list }) => !list.length ? <Empty icon="megaphone" title="No announcements" /> : (
  <div className="list">{list.map((a) => (<div key={a._id} className="list-item"><div><div className="strong">{a.title}</div><div className="muted small clamp">{a.body}</div></div><Badge>{a.category}</Badge></div>))}</div>
);
const Projects = ({ list }) => !list.length ? <Empty icon="folder" title="No projects yet" /> : (
  <div className="list">{list.map((p) => (
    <Link key={p._id} to={`/projects/${p._id}`} className="list-item" style={{ color: 'inherit', textDecoration: 'none', alignItems: 'flex-start' }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="strong">{p.name}</div>
        <div className="muted small">{p.code}{p.topic ? ` · ${p.topic}` : ''} · Due {fmtDate(p.deadline)}</div>
        <div style={{ marginTop: 6 }}><TechTags list={p.technologies} max={4} /></div>
      </div>
      <div style={{ width: 120 }}><ProgressBar value={p.progress || 0} /></div>
    </Link>))}</div>
);

function Admin({ d, nav }) {
  const s = d.stats;
  const [det, setDet] = useState(null);
  const open = (kind, filter, title) => () => setDet({ kind, filter, title });
  return (
    <>
      <div className="grid grid-4">
        <StatCard label="Total employees" value={s.employees} icon="users" hint="Click for list" onClick={open('employees', '', 'All employees')} />
        <StatCard label="Active projects" value={s.activeProjects} icon="folder" tone="blue" hint="Click for details" onClick={open('projects', 'active', 'Active projects')} />
        <StatCard label="Completed projects" value={s.completedProjects} icon="check" tone="green" hint="Click for details" onClick={open('projects', 'completed', 'Completed projects')} />
        <StatCard label="Pending tasks" value={s.pendingTasks} icon="board" tone="amber" hint="Click for list" onClick={open('tasks', 'pending', 'Pending tasks')} />
        <StatCard label="In-progress tasks" value={s.inProgressTasks} icon="timer" tone="blue" hint="Click for list" onClick={open('tasks', 'in_progress', 'In-progress tasks')} />
        <StatCard label="Overdue tasks" value={s.overdueTasks} icon="clock" tone="red" hint="Click for list" onClick={open('tasks', 'overdue', 'Overdue tasks')} />
        <StatCard label="Upcoming meetings" value={s.upcomingMeetings} icon="calendar" tone="purple" hint="Click for list" onClick={open('meetings', '', 'Upcoming meetings')} />
        <StatCard label="Pending leave requests" value={s.pendingLeaves} icon="calendar" tone="amber" hint="Click for list" onClick={open('approvals', 'leave', 'Pending leave requests')} />
        <StatCard label="Present today" value={`${s.presentToday}/${s.employees}`} icon="clock" tone="green" hint="Click for list" onClick={open('present', '', 'Present today')} />
        <StatCard label="Pending approvals" value={s.pendingLeaves + s.pendingExpenses + s.pendingTimesheets} icon="shield" tone="amber" hint={`${s.pendingLeaves} leave · ${s.pendingExpenses} expense · ${s.pendingTimesheets} timesheet`} onClick={open('approvals', '', 'Pending approvals')} />
      </div>
      <div className="grid grid-3 mt">
        <Card title="Tasks completed (last 7 days)" className="" ><Bars data={d.completedLast7Days} x="label" keys={['completed']} names={['Completed']} /></Card>
        <Card title="Tasks by status"><Donut data={d.tasksByStatus} /></Card>
        <Card title="Projects by status"><Donut data={d.projectsByStatus} /></Card>
      </div>
      <div className="grid grid-21 mt">
        <Card title="Recent activity" action={<Link to="/activity">View all</Link>}>
          {!d.recentActivity.length ? <Empty icon="list" title="No activity yet" /> : <div className="list">{d.recentActivity.map((a) => (<div key={a._id} className="list-item"><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar user={a.user} size={28} /><span>{a.message}</span></div><span className="muted small nowrap">{timeAgo(a.createdAt)}</span></div>))}</div>}
        </Card>
        <Card title="Headcount by department"><Bars data={d.departments} horizontal height={240} /></Card>
      </div>
      <Card title="Active projects" className="mt" action={<Link to="/projects">All projects</Link>}>
        {!d.activeProjects.length ? <Empty icon="folder" title="No active projects" /> : <div className="proj-grid">{d.activeProjects.map((p) => <ProjectSummary key={p._id} p={p} onClick={() => nav(`/projects/${p._id}`)} />)}</div>}
      </Card>
      <div className="grid grid-2 mt">
        <Card title="Next meetings" action={<Link to="/meetings">All meetings</Link>}><Meetings list={d.nextMeetings} /></Card>
        <Card title="Announcements" action={<Link to="/announcements">All</Link>}><Announcements list={d.announcements} /></Card>
      </div>
      {det && <DetailModal {...det} onClose={() => setDet(null)} />}
    </>
  );
}

function Manager({ d, nav }) {
  const s = d.stats;
  const [det, setDet] = useState(null);
  const open = (kind, filter, title) => () => setDet({ kind, filter, title });
  return (
    <>
      <div className="grid grid-4">
        <StatCard label="My projects" value={s.myProjects} icon="folder" hint="Click for details" onClick={open('projects', '', 'My projects')} />
        <StatCard label="Team members" value={s.teamSize} icon="users" tone="blue" hint="Click for list" onClick={open('employees', '', 'My team')} />
        <StatCard label="Open tasks" value={s.openTasks} icon="board" tone="amber" hint="Click for list" onClick={open('tasks', 'open', 'Open tasks')} />
        <StatCard label="Waiting for my review" value={s.tasksInReview} icon="eye" tone="purple" hint="Click for list" onClick={open('tasks', 'review', 'Tasks waiting for review')} />
        <StatCard label="Overdue tasks" value={s.overdueTasks} icon="clock" tone="red" hint="Click for list" onClick={open('tasks', 'overdue', 'Overdue tasks')} />
        <StatCard label="Pending approvals" value={s.pendingApprovals} icon="shield" tone="amber" hint={`${d.approvals.leaves} leave · ${d.approvals.expenses} expense · ${d.approvals.timesheets} timesheet`} onClick={open('approvals', '', 'Pending approvals')} />
        <StatCard label="Upcoming meetings" value={s.upcomingMeetings} icon="calendar" tone="green" hint="Click for list" onClick={open('meetings', '', 'Upcoming meetings')} />
      </div>
      <div className="grid grid-3 mt">
        <Card title="Team tasks by status"><Donut data={d.tasksByStatus} /></Card>
        <Card title="Open tasks per team member"><Bars data={d.workload} horizontal height={240} /></Card>
        <Card title="Tasks waiting for review">
          {!d.reviewQueue.length ? <Empty icon="check" title="Nothing to review" text="You are all caught up." /> : <div className="list">{d.reviewQueue.map((t) => (<Link key={t._id} to={`/projects/${t.project?._id}`} className="list-item" style={{ color: 'inherit', textDecoration: 'none' }}><div><div className="strong">{t.title}</div><div className="muted small">{t.project?.name}</div></div><UserCell user={t.assignee} sub="" /></Link>))}</div>}
        </Card>
      </div>
      <div className="grid grid-2 mt">
        <Card title="My projects" action={<Link to="/projects">All projects</Link>}><Projects list={d.projects} /></Card>
        <Card title="Upcoming meetings"><Meetings list={d.nextMeetings} /></Card>
      </div>
      <Card title="Announcements" className="mt"><Announcements list={d.announcements} /></Card>
      {det && <DetailModal {...det} onClose={() => setDet(null)} />}
    </>
  );
}

function Employee({ d, nav, reload }) {
  const s = d.stats;
  const [det, setDet] = useState(null);
  const open = (kind, filter, title) => () => setDet({ kind, filter, title });
  return (
    <>
      <div className="grid grid-4">
        <StatCard label="Assigned tasks" value={s.assignedTasks} icon="board" hint="Click for list" onClick={open('tasks', '', 'My assigned tasks')} />
        <StatCard label="Pending" value={s.pendingTasks} icon="clock" tone="amber" hint="Click for list" onClick={open('tasks', 'pending', 'My pending tasks')} />
        <StatCard label="Completed" value={s.completedTasks} icon="check" tone="green" hint="Click for list" onClick={open('tasks', 'completed', 'My completed tasks')} />
        <StatCard label="Overdue" value={s.overdueTasks} icon="clock" tone="red" hint="Click for list" onClick={open('tasks', 'overdue', 'My overdue tasks')} />
        <StatCard label="Hours logged this month" value={s.hoursThisMonth} icon="timer" tone="blue" onClick={() => nav('/timesheets')} />
        <StatCard label="Days present this month" value={s.daysPresent} icon="calendar" tone="purple" onClick={() => nav('/attendance')} />
      </div>
      <div className="grid grid-3 mt">
        <CheckInCard onChange={reload} />
        <Card title="My tasks by status"><Donut data={d.tasksByStatus} height={220} /></Card>
        <Card title="Leave balance" action={<Link to="/leaves">Apply</Link>}>
          <div className="list">{Object.entries(d.leaveBalance).map(([k, v]) => (<div key={k} className="list-item"><div><div className="strong">{k} leave</div><div className="muted small">{v.used} used · {v.pending} pending</div></div><div className="stat-value" style={{ fontSize: 20 }}>{v.remaining}<span className="muted small"> / {v.total}</span></div></div>))}</div>
        </Card>
      </div>
      <div className="grid grid-2 mt">
        <Card title="Due soon" action={<Link to="/tasks">Task board</Link>}>
          {!d.dueSoon.length ? <Empty icon="check" title="No pending tasks" text="Enjoy the free time!" /> : <div className="list">{d.dueSoon.map((t) => (<Link key={t._id} to={`/projects/${t.project?._id}`} className="list-item" style={{ color: 'inherit', textDecoration: 'none' }}><div><div className="strong">{t.title}</div><div className="muted small">{t.project?.name}</div></div><div style={{ textAlign: 'right' }}><Badge>{t.priority}</Badge><div className={`small ${isOverdue(t) ? 'badge-danger' : 'muted'}`} style={{ marginTop: 4, borderRadius: 6, padding: '0 6px' }}>{isOverdue(t) ? 'Overdue · ' : 'Due '}{fmtDate(t.dueDate)}</div></div></Link>))}</div>}
        </Card>
        <Card title="My projects"><Projects list={d.projects} /></Card>
      </div>
      <div className="grid grid-2 mt">
        <Card title="Upcoming meetings"><Meetings list={d.nextMeetings} /></Card>
        <Card title="Announcements"><Announcements list={d.announcements} /></Card>
      </div>
      {det && <DetailModal {...det} onClose={() => setDet(null)} />}
    </>
  );
}

export default function Dashboard() {
  const { user, company } = useAuth();
  const nav = useNavigate();
  const { data, loading, error, reload } = useFetch(() => api.get('/dashboard'), []);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const label = { admin: 'Company Admin dashboard', manager: 'Project Manager dashboard', employee: 'My workspace' }[user.role];
  return (
    <div className="page">
      <PageHeader title={`${greet}, ${user.name.split(' ')[0]} 👋`} subtitle={`${label} · ${company?.name}`} />
      {user.role !== 'superadmin' && <DiscoveryPanel />}
      <div id="my-workspace" style={{ scrollMarginTop: 80 }}><h2 className="section-title">My workspace</h2></div>
      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : user.role === 'admin' ? <Admin d={data} nav={nav} /> : user.role === 'manager' ? <Manager d={data} nav={nav} /> : <Employee d={data} nav={nav} reload={reload} />}
    </div>
  );
}
