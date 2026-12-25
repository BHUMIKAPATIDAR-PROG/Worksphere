// Shared dropdown sources (loaded from the API, always limited to the logged-in company by the backend)
export const USERS = { endpoint: '/users?limit=500&status=active', label: (u) => `${u.name} · ${u.designation || u.role}` };
export const MANAGERS = { endpoint: '/users?limit=500&status=active&role=manager,admin', label: (u) => `${u.name} · ${u.designation || u.role}` };
export const DEPARTMENTS = { endpoint: '/departments?limit=500', label: (d) => d.name };
export const PROJECTS = { endpoint: '/projects?limit=500', label: (p) => `${p.code} · ${p.name}` };
export const CLIENTS = { endpoint: '/clients?limit=500', label: (c) => c.name };
export const opts = (arr) => arr.map((v) => (Array.isArray(v) ? { value: v[0], label: v[1] } : { value: v, label: v }));
export const isStaff = (u) => u.role === 'admin' || u.role === 'manager';
