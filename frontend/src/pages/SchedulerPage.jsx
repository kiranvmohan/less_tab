import { useState } from 'react';
import Icon from '../components/Icon';
import CalendarPicker from '../components/CalendarPicker';
import SlotGrid from '../components/SlotGrid';
import AppointmentForm from '../components/AppointmentForm';
import { ErrorBanner } from '../components/StateMessage';
import { useAppointments, useDoctors } from '../hooks';
import api from '../api';
import { todayStr, badgeFor, errMsg } from '../utils';

export default function SchedulerPage({ role, addToast }) {
  const canBook = role !== 'Doctor';
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedDoc, setSelectedDoc] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const appts = useAppointments();
  const docs = useDoctors();

  const marked = [...new Set(appts.list.filter(a => a.status !== 'cancelled').map(a => a.date))];
  const dayList = appts.list.filter(a => a.date === selectedDate && (!selectedDoc || a.doctor === selectedDoc));
  const bookedSlots = selectedDoc ? dayList.filter(a => a.status !== 'cancelled').map(a => a.time) : [];

  const startBooking = () => {
    if (!selectedSlot) return addToast('Please select a slot first', 'info');
    if (selectedDate < todayStr()) return addToast('Choose today or a future date to book', 'info');
    setShowForm(true);
  };

  const cancel = async a => {
    if (!window.confirm(`Cancel ${a.patient}'s appointment at ${a.time}? Its pending bill is cancelled too.`)) return;
    try {
      await api.patch(`/appointments/${a.id}/status`, { status: 'cancelled' });
      addToast('Appointment cancelled', 'success');
      appts.reload();
    } catch (e) {
      addToast(errMsg(e, 'Could not cancel'), 'error');
    }
  };

  return (
    <div>
      {showForm && (
        <AppointmentForm
          onClose={() => setShowForm(false)}
          prefillDoctor={selectedDoc} prefillDate={selectedDate} prefillSlot={selectedSlot || ''}
          onSuccess={appt => {
            if (appt?.date) setSelectedDate(appt.date);
            setSelectedSlot(null);
            setShowForm(false);
            addToast('Appointment scheduled!', 'success');
            appts.reload();
          }}
        />
      )}
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-head font-bold" style={{ fontSize: 26 }}>Appointment Scheduler</h2>
        {canBook && <button className="btn btn-primary" onClick={startBooking}><Icon name="plus" size={16} />Book Selected Slot</button>}
      </div>
      <ErrorBanner message={appts.error} onRetry={appts.reload} />
      <div className="sched-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 className="font-head font-bold mb-4" style={{ fontSize: 15 }}>Select Date</h3>
            <CalendarPicker selected={selectedDate} onSelect={d => { setSelectedDate(d); setSelectedSlot(null); }} marked={marked} />
          </div>
          {role !== 'Doctor' && (
            <div className="card">
              <h3 className="font-head font-bold mb-3" style={{ fontSize: 15 }}>Filter by Doctor</h3>
              <select className="form-select" value={selectedDoc} onChange={e => { setSelectedDoc(e.target.value); setSelectedSlot(null); }}>
                <option value="">All Doctors</option>
                {docs.list.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
              {!selectedDoc && <p className="text-xs text-muted mt-2">Pick a doctor to see which slots are already taken.</p>}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {canBook && (
            <div className="card">
              <h3 className="font-head font-bold mb-4" style={{ fontSize: 15 }}>Available Slots — {selectedDate}</h3>
              <SlotGrid selected={selectedSlot} onSelect={setSelectedSlot} booked={bookedSlots} />
              {selectedSlot && (
                <div className="card" style={{ marginTop: 16, background: 'rgba(10,110,92,.05)', border: '1.5px solid rgba(10,110,92,.2)' }}>
                  <p className="font-medium">Selected: {selectedDate} at {selectedSlot}</p>
                </div>
              )}
            </div>
          )}
          <div className="card">
            <h3 className="font-head font-bold mb-4" style={{ fontSize: 15 }}>Appointments on {selectedDate}</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Type</th><th>Status</th>{canBook && <th>Action</th>}</tr></thead>
                <tbody>
                  {appts.loading ? <tr><td colSpan="6" className="text-center">Loading schedule...</td></tr>
                    : dayList.length === 0 ? <tr><td colSpan="6" className="text-center text-muted">No appointments found for this selection.</td></tr>
                    : dayList.map(a => (
                      <tr key={a.id}>
                        <td className="font-medium">{a.time}</td>
                        <td>{a.patient}</td>
                        <td className="text-muted text-sm">{a.doctor}</td>
                        <td>{a.type}</td>
                        <td><span className={`badge badge-${badgeFor(a.status)}`}>{a.status}</span></td>
                        {canBook && <td>{(a.status === 'confirmed' || a.status === 'waiting') && <button className="btn btn-ghost btn-sm" onClick={() => cancel(a)}>Cancel</button>}</td>}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
