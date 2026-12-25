import { useState } from 'react';
import { PageHeader } from '../components/ui';
import Kanban from '../components/Kanban';
import { useOptions } from '../components/ResourcePage';
import { PROJECTS } from '../options';

export default function TaskBoard() {
  const [project, setProject] = useState('all');
  const projects = useOptions(PROJECTS);
  return (
    <div className="page">
      <PageHeader title="Task board" subtitle="Drag cards between columns. Employees move work to Review, managers approve it to Completed.">
        <select className="input" style={{ minWidth: 240 }} value={project} onChange={(e) => setProject(e.target.value)} aria-label="Project"><option value="all">All my projects</option>{projects.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
      </PageHeader>
      <Kanban key={project} projectId={project === 'all' ? undefined : project} />
    </div>
  );
}
