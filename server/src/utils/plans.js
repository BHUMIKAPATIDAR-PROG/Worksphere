// Subscription plans. Billing is SIMULATED (no payment gateway is connected) - limits ARE enforced.
const PLANS = {
  Free: { name: 'Free', price: 0, maxEmployees: 10, features: ['Up to 10 employees', 'Projects and Kanban', 'Attendance and leave', 'Team chat'] },
  Pro: { name: 'Pro', price: 999, maxEmployees: 50, features: ['Up to 50 employees', 'Everything in Free', 'Analytics and CSV export', 'Timesheets and expenses', 'Priority help desk'] },
  Enterprise: { name: 'Enterprise', price: 2999, maxEmployees: null, features: ['Unlimited employees', 'Everything in Pro', 'Performance reviews', 'Activity audit log', 'Dedicated support'] },
};
const limitFor = (plan) => (PLANS[plan] || PLANS.Free).maxEmployees;
module.exports = { PLANS, limitFor };
