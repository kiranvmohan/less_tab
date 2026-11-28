import { useState } from 'react';
import { ErrorBanner } from '../components/StateMessage';
import { useDoctors, useUsers } from '../hooks';
import api from '../api';
import { initials, errMsg } from '../utils';
import { inr } from '../payments';

export default function DoctorsPage({ role, addToast }) {
  const docs = useDoctors();
  const users = useUsers();
  const [loginFor, setLoginFor] = useState(null);
  const [lf, setLf] = useState({ email: '', password: '' });
  const [lerr, setLerr] = useState('');
  const canEdit = role === 'Super Admin';
  const [form, setForm] = useState({ name: '', specialty: '', fee: '' });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = async d => {
    try {
      await api.patch(`/doctors/${d.id}/availability`, { available: !d.available });
      addToast(`${d.name} is now ${d.available ? 'away' : 'available'}`, 'success');
      docs.reload();
    } catch (e) { addToast(errMsg(e, 'Could not update availability'), 'error'); }
  };

  const openLogin = d => {
    setLoginFor(d.id); setLerr('');
    setLf({ email: `${d.name.replace(/^Dr\.?\s*/i, '').split(' ')[0].toLowerCase()}@lesstab.in`, password: '' });
  };
  const createLogin = async d => {
    setLerr('');
    try {
      await api.post('/users', { name: d.name, email: lf.email.trim(), password: lf.password, role: 'Doctor', doctor_id: d.id });
      addToast(`Login created for ${d.name}`, 'success');
      setLoginFor(null);
      users.reload();
    } catch (e) { setLerr(errMsg(e, 'Could not create the login')); }
  };

  const add = async () => {
    const fee = Number(form.fee);
    if (!form.name.trim() || !form.specialty.trim()) return setErr('Name and specialty are required');
    if (!Number.isInteger(fee) || fee <= 0) return setErr('Enter a valid consultation fee in rupees');
    setSaving(true); setErr('');
    try {
      const name = /^dr\.?\s/i.test(form.name.trim()) ? form.name.trim() : `Dr. ${form.name.trim()}`;
      await api.post('/doctors', { name, specialty: form.specialty.trim(), fee });
      addToast('Doctor added', 'success');
      setForm({ name: '', specialty: '', fee: '' });
      docs.reload();
    } catch (e) { setErr(errMsg(e, 'Could not add doctor')); }
    setSaving(false);
  };

  return (
    <div>
      <h2 className="font-head font-bold mb-6" style={{ fontSize: 26 }}>Doctors</h2>
      <ErrorBanner message={docs.error} onRetry={docs.reload} />
      {canEdit && (
        <div className="card mb-6">
          <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>Add a doctor</h3>
          <div className="doc-add-grid">
            <input className="form-input" placeholder="Full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <input className="form-input" placeholder="Specialty" value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} />
            <input className="form-input" type="number" min="1" placeholder="Fee (₹)" value={form.fee} onChange={e => setForm({ ...form, fee: e.target.value })} />
            <button className="btn btn-primary" onClick={add} disabled={saving}>{saving ? 'Adding…' : 'Add'}</button>
          </div>
          {err && <div className="form-error mt-2">⚠ {err}</div>}
        </div>
      )}
      <div className="grid-2">
        {docs.loading ? <div className="skeleton" style={{ height: 160, gridColumn: '1 / -1' }} />
          : docs.list.map(d => (
            <div key={d.id} className="doc-card">
              <div className="flex items-center gap-3">
                <div className="doc-avatar" style={{ width: 52, height: 52 }}>{d.avatar || initials(d.name)}</div>
                <div style={{ flex: 1 }}>
                  <div className="font-head font-bold" style={{ fontSize: 16 }}>{d.name}</div>
                  <div className="text-sm text-muted">{d.specialty} · ★ {d.rating} · {inr(d.fee)}</div>
                </div>
                <span className={`badge badge-${d.available ? 'green' : 'red'}`}>{d.available ? 'Available' : 'Away'}</span>
              </div>
              {canEdit && (
                <>
                  <button className="btn btn-ghost w-full" onClick={() => toggle(d)}>{d.available ? 'Mark as away' : 'Mark as available'}</button>
                  {(() => {
                    const login = users.list.find(u => u.doctor_id === d.id && u.role === 'Doctor');
                    if (login) return <p className="text-xs text-muted">🔑 Login: {login.email}</p>;
                    if (loginFor === d.id) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <input className="form-input" placeholder="Login email" value={lf.email} onChange={e => setLf({ ...lf, email: e.target.value })} />
                          <input className="form-input" type="password" placeholder="Password (8+ chars, letter and number)" value={lf.password} onChange={e => setLf({ ...lf, password: e.target.value })} />
                          {lerr && <div className="form-error">⚠ {lerr}</div>}
                          <div className="flex gap-2">
                            <button className="btn btn-primary btn-sm" onClick={() => createLogin(d)}>Create login</button>
                            <button className="btn btn-ghost btn-sm" onClick={() => setLoginFor(null)}>Cancel</button>
                          </div>
                        </div>
                      );
                    }
                    return <button className="btn btn-ghost btn-sm" onClick={() => openLogin(d)}>🔑 Create login</button>;
                  })()}
                </>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
