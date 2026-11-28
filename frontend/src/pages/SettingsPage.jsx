import { useState } from 'react';
import api from '../api';
import { errMsg } from '../utils';

export default function SettingsPage({ role, userName, addToast }) {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!f.current || !f.next) return setErr('Fill in all fields');
    if (f.next.length < 8 || !/[A-Za-z]/.test(f.next) || !/\d/.test(f.next)) return setErr('New password must be at least 8 characters with a letter and a number');
    if (f.next !== f.confirm) return setErr('New passwords do not match');
    if (f.next === f.current) return setErr('New password must be different from the current one');
    setSaving(true); setErr('');
    try {
      await api.post('/auth/change-password', { current: f.current, next: f.next });
      addToast('Password changed', 'success');
      setF({ current: '', next: '', confirm: '' });
    } catch (e) { setErr(errMsg(e, 'Could not change password')); }
    setSaving(false);
  };
  const field = (k, label) => (
    <div className="form-group"><label className="form-label">{label}</label>
      <input className="form-input" type="password" autoComplete={k === 'current' ? 'current-password' : 'new-password'} value={f[k]} onChange={e => { setF({ ...f, [k]: e.target.value }); setErr(''); }} /></div>
  );

  return (
    <div>
      <h2 className="font-head font-bold mb-6" style={{ fontSize: 26 }}>Settings</h2>
      <div className="grid-2 gap-6">
        <div className="card">
          <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>Your account</h3>
          <div className="flex justify-between mb-2"><span className="text-muted text-sm">Name</span><span className="font-medium">{userName || '—'}</span></div>
          <div className="flex justify-between"><span className="text-muted text-sm">Role</span><span className="badge badge-green">{role}</span></div>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="font-head font-bold" style={{ fontSize: 16 }}>Change password</h3>
          {field('current', 'Current password')}{field('next', 'New password')}{field('confirm', 'Confirm new password')}
          {err && <div className="form-error">⚠ {err}</div>}
          <button className="btn btn-primary" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Update password'}</button>
        </div>
      </div>
    </div>
  );
}
