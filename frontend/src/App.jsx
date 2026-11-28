import { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import { ToastContainer, useToast } from './components/Toast';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import './utilities.css';

const AppShell = lazy(() => import('./pages/AppShell'));
const ROLE_KEY = 'lesstab_role';
const readName = () => { try { return sessionStorage.getItem('lesstab_name') || ''; } catch { return ''; } };
const readRole = () => { try { return sessionStorage.getItem(ROLE_KEY); } catch { return null; } };

function Routing() {
  const nav = useNavigate();
  const [role, setRole] = useState(readRole); // survives page refresh
  const [userName, setUserName] = useState(readName);
  const { toasts, add: addToast, remove } = useToast();

  const handleLogin = (r, token, name) => { try { sessionStorage.setItem(ROLE_KEY, r); sessionStorage.setItem('lesstab_token', token); sessionStorage.setItem('lesstab_name', name || ''); } catch { /* ignore */ } setRole(r); setUserName(name || ''); addToast(`Welcome back, ${r}!`, 'success'); nav('/app', { replace: true }); };
  const handleLogout = () => { try { sessionStorage.removeItem(ROLE_KEY); sessionStorage.removeItem('lesstab_token'); sessionStorage.removeItem('lesstab_name'); } catch { /* ignore */ } setRole(null); nav('/', { replace: true }); };

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage onGoToLogin={() => nav('/login')} />} />
        <Route path="/login" element={role ? <Navigate to="/app" replace /> : <LoginPage onLogin={handleLogin} addToast={addToast} />} />
        <Route path="/app/*" element={role
          ? <Suspense fallback={<div className="skeleton" style={{ height: '100vh' }} />}><AppShell role={role} userName={userName} onLogout={handleLogout} addToast={addToast} /></Suspense>
          : <Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer toasts={toasts} onRemove={remove} />
    </>
  );
}

export default function App() {
  return <ErrorBoundary><BrowserRouter><Routing /></BrowserRouter></ErrorBoundary>;
}
