// Single source of truth for navigation + role access
export const ALL = [
  { key: 'dashboard', path: '/app', label: 'Dashboard', icon: '📊', end: true },
  { key: 'scheduler', path: '/app/scheduler', label: 'Scheduler', icon: '📅' },
  { key: 'booking', path: '/app/booking', label: 'Book Appointment', icon: '➕' },
  { key: 'patients', path: '/app/patients', label: 'Patients', icon: '👥' },
  { key: 'records', path: '/app/records', label: 'Patient Records', icon: '📁' },
  { key: 'billing', path: '/app/billing', label: 'Billing & Payments', icon: '💳' },
  { key: 'doctors', path: '/app/doctors', label: 'Doctors', icon: '🩺' },
  { key: 'analytics', path: '/app/analytics', label: 'Analytics', icon: '📈' },
  { key: 'settings', path: '/app/settings', label: 'Settings', icon: '⚙️' },
];
const ACCESS = {
  'Super Admin': ALL.map(n => n.key),
  Doctor: ['dashboard', 'scheduler', 'patients', 'records', 'settings'],
  Receptionist: ['dashboard', 'scheduler', 'booking', 'patients', 'billing', 'settings'],
};
export const navFor = role => ALL.filter(n => (ACCESS[role] || []).includes(n.key));
export const can = (role, key) => (ACCESS[role] || []).includes(key);
