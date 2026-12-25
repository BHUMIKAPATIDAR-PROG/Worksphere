import { PageHeader } from '../components/ui';
import CompanyDirectory from '../components/CompanyDirectory';

export default function Companies() {
  return (
    <div className="page">
      <PageHeader title="Company directory" subtitle="Companies using WorkSphere - public profile, work culture and values. Internal project data is never shown." />
      <CompanyDirectory />
    </div>
  );
}
