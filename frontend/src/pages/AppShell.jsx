import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';
import ErrorBoundary from '../components/ErrorBoundary';
import { SuperAdminDashboard, DoctorDashboard, ReceptionistDashboard } from './DashboardPages';
import { ALL, can } from '../nav';

// Loaded on demand so the first screen appears quickly
const SchedulerPage = lazy(() => import('./SchedulerPage'));
const BookingPage = lazy(() => import('./BookingPage'));
const PatientsPage = lazy(() => import('./PatientsPage'));
const BillingPage = lazy(() => import('./BillingPage'));
const CheckoutPage = lazy(() => import('./CheckoutPage'));
const DoctorsPage = lazy(() => import('./DoctorsPage'));
const AnalyticsPage = lazy(() => import('./AnalyticsPage'));
const SettingsPage = lazy(() => import('./SettingsPage'));

const roleColors = { 'Super Admin': '#f59e0b', Doctor: '#00c9a7', Receptionist: '#60a5fa' };

export default function AppShell({ role, userName, onLogout, addToast }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const title = pathname.includes('/billing/pay') ? 'Checkout' : (ALL.find(n => n.path === pathname)?.label || 'LessTab EMR');
  const go = key => nav(ALL.find(n => n.key === key).path);
  const guard = (key, el) => (can(role, key) ? el : <Navigate to="/app" replace />);

  const dashboard = role === 'Super Admin' ? <SuperAdminDashboard setPage={go} addToast={addToast} />
    : role === 'Doctor' ? <DoctorDashboard name={userName} addToast={addToast} />
    : <ReceptionistDashboard setPage={go} addToast={addToast} />;

  return (
    <div className="app-shell">
      <Sidebar role={role} onLogout={onLogout} />
      <div className="main-content">
        <div className="topbar">
          <div className="flex items-center gap-3">
            {pathname !== '/app' && (
              <button className="btn btn-ghost btn-sm" aria-label="Go back" onClick={() => (window.history.state?.idx > 0 ? nav(-1) : nav('/app'))}>
                <Icon name="chevronLeft" size={16} />Back
              </button>
            )}
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-actions">
            <button className="notif-btn" aria-label="Notifications" onClick={() => addToast('No new notifications', 'info')}><Icon name="bell" size={16} /></button>
            <div className="flex items-center gap-2">
              <div className="avatar" style={{ background: roleColors[role] + '22', color: roleColors[role] }}>{role[0]}{role.split(' ')[1]?.[0] || ''}</div>
              <span className="text-sm font-medium">{userName || role}</span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onLogout}><Icon name="logout" size={14} />Logout</button>
          </div>
        </div>
        <div className="page-body">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<div className="skeleton" style={{ height: 220 }} />}>
              <Routes>
                <Route index element={dashboard} />
                <Route path="scheduler" element={guard('scheduler', <SchedulerPage role={role} addToast={addToast} />)} />
                <Route path="booking" element={guard('booking', <BookingPage addToast={addToast} />)} />
                <Route path="patients" element={guard('patients', <PatientsPage />)} />
                <Route path="records" element={guard('records', <PatientsPage title="Patient Records" />)} />
                <Route path="billing" element={guard('billing', <BillingPage />)} />
                <Route path="billing/pay/:id" element={guard('billing', <CheckoutPage addToast={addToast} />)} />
                <Route path="doctors" element={guard('doctors', <DoctorsPage role={role} addToast={addToast} />)} />
                <Route path="analytics" element={guard('analytics', <AnalyticsPage />)} />
                <Route path="settings" element={guard('settings', <SettingsPage role={role} userName={userName} addToast={addToast} />)} />
                <Route path="*" element={<Navigate to="/app" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
