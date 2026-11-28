import { useState, useEffect } from 'react';
import Icon from '../components/Icon';
import { ErrorBanner } from '../components/StateMessage';
import { useAppointments } from '../hooks';
import { initials, badgeFor } from '../utils';

const keyOf = a => `${(a.patient || '').trim().toLowerCase()}|${a.phone || ''}`;

function ChartModal({ patient, visits, onClose }) {
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="flex items-center gap-3 mb-4">
          <div className="avatar avatar-primary" style={{ width: 44, height: 44 }}>{initials(patient.name)}</div>
          <div>
            <h2 className="font-head font-bold" style={{ fontSize: 20 }}>{patient.name}</h2>
            <div className="text-sm text-muted">Age {patient.age} · Ph: {patient.phone || 'N/A'} · {visits.length} visit(s)</div>
          </div>
        </div>
        <div className="table-wrap" style={{ maxHeight: 320, overflow: 'auto' }}>
          <table>
            <thead><tr><th>Date</th><th>Time</th><th>Doctor</th><th>Type</th><th>Status</th></tr></thead>
            <tbody>
              {[...visits].reverse().map(v => (
                <tr key={v.id}>
                  <td>{v.date}</td><td>{v.time}</td><td className="text-muted text-sm">{v.doctor}</td><td>{v.type}</td>
                  <td><span className={`badge badge-${badgeFor(v.status)}`}>{v.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visits.some(v => v.notes) && (
          <div className="mt-2"><div className="form-label">Notes</div>
            {[...visits].reverse().filter(v => v.notes).map(v => <p key={v.id} className="text-sm text-muted">{v.date}: {v.notes}</p>)}
          </div>
        )}
        <div className="flex" style={{ justifyContent: 'flex-end', marginTop: 16 }}><button className="btn btn-ghost" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

export default function PatientsPage({ title = 'Patients Master Index' }) {
  const appts = useAppointments(); // already sorted by date and time
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);

  const map = new Map();
  appts.list.forEach(a => {
    if (!a.patient || a.status === 'cancelled') return;
    map.set(keyOf(a), { key: keyOf(a), name: a.patient, age: a.age, phone: a.phone, doctor: a.doctor, type: a.type, date: a.date });
  });
  const q = search.trim().toLowerCase();
  const patients = [...map.values()].filter(p => p.name.toLowerCase().includes(q) || (p.phone || '').includes(q));

  return (
    <div>
      {open && <ChartModal patient={open} visits={appts.list.filter(a => keyOf(a) === open.key)} onClose={() => setOpen(null)} />}
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-head font-bold" style={{ fontSize: 26 }}>{title}</h2>
        <div className="search-bar" style={{ width: 280 }}>
          <Icon name="search" size={15} />
          <input placeholder="Search by name or phone..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <ErrorBanner message={appts.error} onRetry={appts.reload} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Patient</th><th>Age</th><th>Latest Physician</th><th>Visit Type</th><th>Latest Visit</th><th>Action</th></tr></thead>
          <tbody>
            {appts.loading ? <tr><td colSpan="6" className="text-center">Loading patients...</td></tr>
              : patients.length === 0 ? <tr><td colSpan="6" className="text-center text-muted">{q ? 'No patient matches your search.' : 'No patients yet. They appear after an appointment is booked.'}</td></tr>
              : patients.map(p => (
                <tr key={p.key}>
                  <td><div className="flex items-center gap-2"><div className="avatar avatar-primary" style={{ width: 32, height: 32, fontSize: 12 }}>{initials(p.name)}</div>
                    <div><div className="font-medium" style={{ fontSize: 14 }}>{p.name}</div><div className="text-xs text-muted">Ph: {p.phone || 'N/A'}</div></div></div></td>
                  <td>{p.age}</td>
                  <td className="text-sm text-muted">{p.doctor}</td>
                  <td><span className="badge badge-blue">{p.type}</span></td>
                  <td className="text-muted text-sm">{p.date}</td>
                  <td><button className="btn btn-ghost btn-sm" onClick={() => setOpen(p)}><Icon name="eye" size={14} />View Chart</button></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
