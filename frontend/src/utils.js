// Small shared helpers used across pages
export const todayStr = () => new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD
export const asArray = d => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : []);
export const errMsg = (e, fallback) =>
  e?.response?.data?.message || (e?.request && !e?.response ? 'Cannot reach the server. Is the backend running?' : fallback);
export const initials = n => (n || '').replace(/^Dr\.?\s*/i, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'P';
export const badgeFor = s => ({ confirmed: 'green', waiting: 'blue', 'in-progress': 'amber', completed: 'gray', cancelled: 'red', paid: 'green', pending: 'amber' })[s] || 'gray';
