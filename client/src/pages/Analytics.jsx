import { api } from '../api';
import { useAuth, useUi } from '../context';
import { Card, ErrorBox, Icon, PageHeader, ProgressBar, Spinner, UserCell, useFetch } from '../components/ui';
import { Bars, Donut, Lines } from '../components/charts';
import { money } from '../utils';

const REPORTS = [['projects', 'Projects'], ['tasks', 'Tasks'], ['attendance', 'Attendance'], ['leaves', 'Leaves'], ['expenses', 'Expenses'], ['timesheets', 'Timesheets'], ['employees', 'Employees', 'admin']];

export default function Analytics() {
  const { user } = useAuth();
  const ui = useUi();
  const { data: d, loading, error, reload } = useFetch(() => api.get('/analytics'), []);
  return (
    <div className="page">
      <PageHeader title="Analytics & reports" subtitle={user.role === 'admin' ? 'Company-wide insights calculated from live data' : 'Insights for your projects and team'}>
        <button className="btn btn-ghost" onClick={reload}><Icon name="refresh" /> Refresh</button>
      </PageHeader>
      {loading && !d ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-2">
            <Card title="Tasks created vs completed (6 months)"><Lines data={d.taskTrend} keys={['created', 'completed']} names={['Created', 'Completed']} /></Card>
            <Card title="Attendance rate by month"><Lines data={d.attendanceTrend} keys={['rate']} names={['Attendance %']} unit="%" /></Card>
          </div>
          <div className="grid grid-2 mt">
            <Card title="Project completion (%)"><Bars data={d.projectProgress} keys={['progress']} names={['Progress']} horizontal height={Math.max(240, d.projectProgress.length * 38)} unit="%" /></Card>
            <Card title="Approved hours by project"><Bars data={d.hoursByProject} horizontal height={Math.max(240, d.hoursByProject.length * 38)} unit=" h" /></Card>
          </div>
          <div className="grid grid-3 mt">
            <Card title="Approved expenses by category (₹)"><Donut data={d.expensesByCategory} /></Card>
            <Card title="Approved leave days by type"><Donut data={d.leavesByType} /></Card>
            <Card title="Headcount by department"><Bars data={d.headcountByDepartment} horizontal height={240} /></Card>
          </div>
          <Card title="Employee productivity (top 10 by completed tasks)" className="mt">
            {!d.productivity.length ? <div className="muted center-pad">No assigned tasks yet</div> : (
              <div className="table-wrap"><table className="table"><thead><tr><th>Employee</th><th>Assigned</th><th>Completed</th><th>Completion</th><th>On-time</th></tr></thead>
                <tbody>{d.productivity.map((p) => (<tr key={p.user._id}><td><UserCell user={p.user} /></td><td>{p.assigned}</td><td>{p.completed}</td><td style={{ minWidth: 150 }}><ProgressBar value={Math.round((p.completed / p.assigned) * 100)} /></td><td>{p.onTimePct}%</td></tr>))}</tbody></table></div>
            )}
          </Card>
          <Card title="Download reports (CSV - opens in Excel / Google Sheets)" className="mt">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {REPORTS.filter((r) => !r[2] || r[2] === user.role).map(([k, l]) => <button key={k} className="btn" onClick={() => api.download(`/export/${k}`, `worksphere-${k}.csv`).then(() => ui.toast.success(`${l} report downloaded`)).catch((e) => ui.toast.error(e.message))}><Icon name="download" size={15} /> {l}</button>)}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
export { money };
