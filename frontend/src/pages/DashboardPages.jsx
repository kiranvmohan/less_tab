import { useState } from 'react';
import Icon from '../components/Icon';
import AppointmentForm from '../components/AppointmentForm';
import { ErrorBanner } from '../components/StateMessage';
import { useAppointments, useDoctors } from '../hooks';
import api from '../api';
import { todayStr, initials, badgeFor, errMsg } from '../utils';

const notCancelled = list => list.filter(a => a.status !== 'cancelled');
const dotColor = s => (s === 'in-progress' ? '#f59e0b' : s === 'confirmed' ? '#10b981' : s === 'waiting' ? '#60a5fa' : '#94a3b8');

async function changeStatus(a, status, addToast, reload, okMsg) {
  try {
    await api.patch(`/appointments/${a.id}/status`, { status });
    addToast(okMsg || `${a.patient}: ${status}`, 'success');
    reload();
  } catch (e) {
    addToast(errMsg(e, 'Could not update status'), 'error');
  }
}

export function SuperAdminDashboard({ setPage, addToast }) {
  const [showForm, setShowForm] = useState(false);
  const appts = useAppointments();
  const docs = useDoctors();
  const today = todayStr();
  const live = notCancelled(appts.list);
  const todays = live.filter(a => a.date === today);
  const upcoming = live.filter(a => a.date > today);
  const available = docs.list.filter(d => d.available).length;
  const maxPatients = Math.max(1, ...docs.list.map(d => d.patients));
  const loading = appts.loading;

  const stats = [
    { label: "Today's Appointments", value: todays.length, note: `${todays.filter(a => a.status === 'completed').length} completed` },
    { label: 'Upcoming', value: upcoming.length, note: 'After today' },
    { label: 'Active Doctors', value: `${available}/${docs.list.length}`, note: `${docs.list.length - available} unavailable` },
    { label: 'Waiting Now', value: todays.filter(a => a.status === 'waiting').length, note: 'Checked in' },
  ];

  return (
    <div>
      {showForm && (
        <AppointmentForm
          onClose={() => setShowForm(false)}
          onSuccess={() => { setShowForm(false); addToast('Appointment booked successfully!', 'success'); appts.reload(); }}
        />
      )}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-head font-bold" style={{ fontSize: 26 }}>Overview</h2>
          <p className="text-sm text-muted mt-1">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={16} />New Appointment</button>
      </div>
      <ErrorBanner message={appts.error || docs.error} onRetry={() => { appts.reload(); docs.reload(); }} />

      <div className="grid-4 mb-6">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{loading ? '...' : s.value}</div>
            <div className="stat-change">{s.note}</div>
          </div>
        ))}
      </div>

      <div className="grid-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-head font-bold" style={{ fontSize: 16 }}>Today's Appointments</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage('scheduler')}>View All</button>
          </div>
          <div className="timeline">
            {loading ? <div className="skeleton" style={{ height: 40, width: '100%' }} />
              : todays.length === 0 ? <p className="text-sm text-muted">No appointments today.</p>
              : todays.slice(0, 5).map(a => (
                <div key={a.id} className="timeline-item">
                  <div className="timeline-time">{a.time}</div>
                  <div className="timeline-dot" style={{ background: dotColor(a.status) }} />
                  <div className="timeline-content">
                    <div className="timeline-name">{a.patient} <span className="text-xs text-muted">– age {a.age}</span></div>
                    <div className="timeline-detail">{a.doctor} · {a.type}</div>
                  </div>
                  <div className={`badge badge-${badgeFor(a.status)}`} style={{ alignSelf: 'flex-start', marginTop: 2 }}>{a.status}</div>
                </div>
              ))}
          </div>
        </div>

        <div className="card">
          <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>Doctor Availability</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {docs.list.length === 0 && <p className="text-sm text-muted">{docs.loading ? 'Loading…' : 'No doctors added yet.'}</p>}
            {docs.list.map(doc => (
              <div key={doc.id} className="flex items-center gap-3">
                <div className="doc-avatar">{doc.avatar || initials(doc.name)}</div>
                <div style={{ flex: 1 }}>
                  <div className="flex items-center justify-between">
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{doc.name}</span>
                    <span className={`badge badge-${doc.available ? 'green' : 'red'}`}>{doc.available ? 'Available' : 'Away'}</span>
                  </div>
                  <div className="text-xs text-muted mt-1">{doc.specialty} · ★ {doc.rating} · {doc.patients.toLocaleString()} patients</div>
                  <div className="progress-bar mt-2"><div className="progress-fill" style={{ width: `${(doc.patients / maxPatients * 100).toFixed(0)}%` }} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DoctorDashboard({ name, addToast }) {
  const appts = useAppointments(); // the backend only returns this doctor's own appointments
  const today = todayStr();
  const nowHM = new Date().toTimeString().slice(0, 5);
  const live = notCancelled(appts.list);
  const todays = live.filter(a => a.date === today);
  const upcoming = live.filter(a => a.date >= today && a.status !== 'completed');
  const next = todays.find(a => a.time >= nowHM && (a.status === 'confirmed' || a.status === 'waiting'));
  const schedule = appts.list.filter(a => a.date >= today);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const loading = appts.loading;

  const stats = [
    { label: "Today's Patients", value: todays.length, icon: '👥' },
    { label: 'Completed Today', value: todays.filter(a => a.status === 'completed').length, icon: '✅' },
    { label: 'Next Patient', value: next ? `${next.time} · ${next.patient}` : '—', icon: '⏰' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-head font-bold" style={{ fontSize: 26 }}>{greeting}, {name || 'Doctor'}</h2>
          <p className="text-sm text-muted mt-1">{loading ? 'Loading…' : `${todays.length} appointment(s) today · ${upcoming.length} upcoming`}</p>
        </div>
        <div className="flex gap-2 items-center">
          <button className="btn btn-ghost btn-sm" onClick={appts.reload}>↻ Refresh</button>
          <span className="badge badge-green" style={{ fontSize: 13, padding: '6px 14px' }}>● On Duty</span>
        </div>
      </div>
      <ErrorBanner message={appts.error} onRetry={appts.reload} />

      <div className="grid-3 mb-6">
        {stats.map(s => (
          <div key={s.label} className="stat-card flex-col" style={{ gap: 8 }}>
            <span style={{ fontSize: 26 }}>{s.icon}</span>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={typeof s.value === 'string' && s.value.length > 8 ? { fontSize: 18 } : undefined}>{loading ? '...' : s.value}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>My Schedule</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Age</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center">Loading your appointments...</td></tr>
                : schedule.length === 0 ? <tr><td colSpan="7" className="text-center text-muted">No appointments booked for you yet.</td></tr>
                : schedule.map(a => (
                  <tr key={a.id}>
                    <td className="text-muted text-sm">{a.date === today ? 'Today' : a.date}</td>
                    <td><span className="font-medium">{a.time}</span></td>
                    <td><div className="flex items-center gap-2"><div className="avatar avatar-primary" style={{ width: 30, height: 30, fontSize: 11 }}>{initials(a.patient)}</div>{a.patient}</div></td>
                    <td className="text-muted">{a.age}</td>
                    <td>{a.type}</td>
                    <td><span className={`badge badge-${badgeFor(a.status)}`}>{a.status}</span></td>
                    <td>
                      {(a.status === 'confirmed' || a.status === 'waiting') && <button className="btn btn-ghost btn-sm" onClick={() => changeStatus(a, 'in-progress', addToast, appts.reload)}>Start</button>}
                      {a.status === 'in-progress' && <button className="btn btn-primary btn-sm" onClick={() => changeStatus(a, 'completed', addToast, appts.reload)}><Icon name="check" size={13} />Complete</button>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReceptionistDashboard({ setPage, addToast }) {
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState('');
  const appts = useAppointments();
  const today = todayStr();
  const todays = notCancelled(appts.list).filter(a => a.date === today);
  const queue = todays.filter(a => a.patient.toLowerCase().includes(q.trim().toLowerCase()));
  const loading = appts.loading;

  const stats = [
    { label: 'Checked In', value: todays.filter(a => ['waiting', 'in-progress', 'completed'].includes(a.status)).length, note: 'Arrived today' },
    { label: 'Waiting', value: todays.filter(a => a.status === 'waiting').length, note: 'In the queue' },
    { label: "Today's Total", value: todays.length, note: 'Booked for today' },
  ];

  const markAbsent = a => {
    if (window.confirm(`Mark ${a.patient} as absent? This cancels the appointment and its pending bill.`)) {
      changeStatus(a, 'cancelled', addToast, appts.reload, `${a.patient} marked absent`);
    }
  };

  return (
    <div>
      {showForm && (
        <AppointmentForm
          onClose={() => setShowForm(false)}
          onSuccess={() => { setShowForm(false); addToast('Appointment booked!', 'success'); appts.reload(); }}
        />
      )}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-head font-bold" style={{ fontSize: 26 }}>Reception Desk</h2>
          <p className="text-sm text-muted mt-1">Managing today's flow</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={() => setPage('scheduler')}>Scheduler</button>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={16} />Quick Book</button>
        </div>
      </div>
      <ErrorBanner message={appts.error} onRetry={appts.reload} />

      <div className="grid-3 mb-6">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{loading ? '...' : s.value}</div>
            <div className="stat-change">{s.note}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-head font-bold" style={{ fontSize: 16 }}>Today's Appointment Queue</h3>
          <div className="search-bar" style={{ width: 220 }}>
            <Icon name="search" size={15} /><input placeholder="Search patient..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Token</th><th>Patient</th><th>Time</th><th>Doctor</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center">Loading queue...</td></tr>
                : queue.length === 0 ? <tr><td colSpan="7" className="text-center text-muted">{q ? 'No patient matches your search.' : 'No appointments scheduled for today.'}</td></tr>
                : queue.map(a => (
                  <tr key={a.id}>
                    <td><span className="font-head font-bold" style={{ fontSize: 16 }}>#{String(todays.indexOf(a) + 1).padStart(2, '0')}</span></td>
                    <td><div className="flex items-center gap-2"><div className="avatar avatar-primary" style={{ width: 30, height: 30, fontSize: 11 }}>{initials(a.patient)}</div>
                      <div><div className="font-medium" style={{ fontSize: 14 }}>{a.patient}</div><div className="text-xs text-muted">Age {a.age}</div></div></div></td>
                    <td className="font-medium">{a.time}</td>
                    <td className="text-muted text-sm">{a.doctor}</td>
                    <td>{a.type}</td>
                    <td><span className={`badge badge-${badgeFor(a.status)}`}>{a.status}</span></td>
                    <td>
                      <div className="flex gap-2">
                        {a.status === 'confirmed' && <button className="btn btn-ghost btn-sm" title="Check in" onClick={() => changeStatus(a, 'waiting', addToast, appts.reload, `${a.patient} checked in`)}><Icon name="check" size={13} /></button>}
                        {(a.status === 'confirmed' || a.status === 'waiting') && <button className="btn btn-ghost btn-sm" title="Mark absent" onClick={() => markAbsent(a)}><Icon name="x" size={13} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
