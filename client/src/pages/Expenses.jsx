import { api } from '../api';
import ResourcePage from '../components/ResourcePage';
import { Badge, UserCell } from '../components/ui';
import { fmtDate, idOf, money } from '../utils';
import { USERS, opts } from '../options';

const CATS = ['Travel', 'Food', 'Software', 'Hardware', 'Training', 'Other'];
export default function Expenses() {
  const rev = (status) => async ({ row, reload, ui }) => {
    if (status === 'Rejected' && !(await ui.confirm(`Reject "${row.title}" (${money(row.amount)})?`, { danger: true, okLabel: 'Reject' }))) return;
    await api.put(`/expenses/${row._id}/review`, { status }); ui.toast.success(`Expense ${status.toLowerCase()}`); reload();
  };
  const reviewer = (u, r) => (u.role === 'admin' || u.role === 'manager') && r.status === 'Pending' && (idOf(r.user) !== u._id || u.role === 'admin');
  return (
    <ResourcePage config={{
      title: 'Expense requests', subtitle: 'Submit expense claims and track approvals', endpoint: '/expenses', singular: 'Expense', createLabel: 'New expense', emptyIcon: 'wallet', emptyTitle: 'No expense claims', exportType: 'expenses', searchPlaceholder: 'Search expenses…',
      canCreate: () => true, canEdit: (u, r) => idOf(r.user) === u._id && r.status === 'Pending', canDelete: (u, r) => (idOf(r.user) === u._id && r.status === 'Pending') || u.role === 'admin',
      filters: [{ key: 'status', label: 'Status', options: opts(['Pending', 'Approved', 'Rejected']) }, { key: 'category', label: 'Category', options: opts(CATS) }, { key: 'user', label: 'Employee', optionsFrom: USERS }],
      columns: [{ label: 'Date', render: (r) => fmtDate(r.date) }, { label: 'Employee', render: (r) => <UserCell user={r.user} /> }, { label: 'Expense', render: (r) => <div><div className="strong">{r.title}</div><div className="muted small">{r.category}</div></div> }, { label: 'Amount', render: (r) => <span className="strong">{money(r.amount)}</span> }, { label: 'Status', render: (r) => <div><Badge>{r.status}</Badge>{r.reviewedBy && <div className="muted small">by {r.reviewedBy.name}</div>}</div> }],
      fields: [
        { name: 'title', label: 'Title', required: true, full: true }, { name: 'category', label: 'Category', type: 'select', required: true, default: 'Other', options: opts(CATS) },
        { name: 'amount', label: 'Amount (₹)', type: 'number', required: true, min: 1 }, { name: 'date', label: 'Expense date', type: 'date', default: () => new Date().toLocaleDateString('sv-SE') }, { name: 'description', label: 'Details', type: 'textarea' },
      ],
      rowActions: [{ label: 'Approve', kind: 'btn-outline-success', show: reviewer, onClick: rev('Approved') }, { label: 'Reject', kind: 'btn-outline-danger', show: reviewer, onClick: rev('Rejected') }],
    }} />
  );
}
