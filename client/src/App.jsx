import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import { Forgot, Login, PublicCompanies, Register, Reset } from './pages/Auth';

const page = (loader) => lazy(loader);
const Dashboard = page(() => import('./pages/Dashboard'));
const Employees = page(() => import('./pages/Employees'));
const { Departments, Clients } = { Departments: page(() => import('./pages/Departments')), Clients: page(() => import('./pages/Clients')) };
const Projects = page(() => import('./pages/Projects'));
const ProjectDetail = page(() => import('./pages/ProjectDetail'));
const TaskBoard = page(() => import('./pages/TaskBoard'));
const Attendance = page(() => import('./pages/Attendance'));
const Leaves = page(() => import('./pages/Leaves'));
const Meetings = page(() => import('./pages/Meetings'));
const Chat = page(() => import('./pages/Chat'));
const Announcements = page(() => import('./pages/Announcements'));
const Documents = page(() => import('./pages/Documents'));
const Analytics = page(() => import('./pages/Analytics'));
const Performance = page(() => import('./pages/Performance'));
const Timesheets = page(() => import('./pages/Timesheets'));
const Expenses = page(() => import('./pages/Expenses'));
const Activity = page(() => import('./pages/Activity'));
const Notifications = page(() => import('./pages/Notifications'));
const Settings = page(() => import('./pages/Settings'));
const Helpdesk = page(() => import('./pages/Helpdesk'));
const Companies = page(() => import('./pages/Companies'));
const SuperAdmin = page(() => import('./pages/SuperAdmin'));

function Guard({ children, roles }) {
  const { user } = useAuth();
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();
  const [theme, setThemeState] = useState(() => { try { return localStorage.getItem('ws_theme') || 'light'; } catch { return 'light'; } });
  const setTheme = (t) => { setThemeState(t); try { localStorage.setItem('ws_theme', t); } catch { /* ignore */ } };
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);

  if (loading) return <Spinner label="Starting WorkSphere…" />;
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/companies" element={<PublicCompanies />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset" element={<Reset />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  const staff = ['admin', 'manager'];
  const isSuper = user.role === 'superadmin';
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<Layout theme={theme} setTheme={setTheme} />}>
          <Route index element={isSuper ? <Navigate to="/super" replace /> : <Dashboard />} />
          <Route path="/super" element={<Guard roles={['superadmin']}><SuperAdmin /></Guard>} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/companies" element={<Companies />} />
          {!isSuper && (
            <>
              <Route path="/employees" element={<Employees />} />
              <Route path="/departments" element={<Departments />} />
              <Route path="/clients" element={<Guard roles={staff}><Clients /></Guard>} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/tasks" element={<TaskBoard />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/leaves" element={<Leaves />} />
              <Route path="/meetings" element={<Meetings />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/analytics" element={<Guard roles={staff}><Analytics /></Guard>} />
              <Route path="/performance" element={<Performance />} />
              <Route path="/timesheets" element={<Timesheets />} />
              <Route path="/expenses" element={<Expenses />} />
              <Route path="/helpdesk" element={<Helpdesk />} />
              <Route path="/activity" element={<Activity />} />
              <Route path="/notifications" element={<Notifications />} />
            </>
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
