import { useState, useEffect } from 'react';
import api from '../api';
import { useDoctors } from '../hooks';
import { todayStr, errMsg } from '../utils';

const SLOTS = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];
const TYPES = ['Consultation', 'Follow-up', 'Check-up', 'Emergency'];

export default function AppointmentForm({ onClose, onSuccess, prefillDoctor = '', prefillDate = '', prefillSlot = '' }) {
  const docs = useDoctors();
  const [form, setForm] = useState({
    patient: '', phone: '', age: '', doctor: prefillDoctor,
    date: prefillDate || todayStr(), slot: prefillSlot, type: 'Consultation', notes: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '', server: '' })); };

  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const validate = () => {
    const e = {};
    if (!form.patient.trim()) e.patient = 'Patient name is required';
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) e.phone = 'Enter a valid 10-digit mobile number';
    if (!form.age || form.age < 0 || form.age > 120) e.age = 'Enter a valid age';
    if (!form.doctor) e.doctor = 'Please select a doctor';
    if (!form.date || form.date < todayStr()) e.date = 'Choose today or a future date';
    if (!form.slot) e.slot = 'Please select a time slot';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (submitting || !validate()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/appointments', { ...form, time: form.slot });
      onSuccess(data);
    } catch (error) {
      setErrors({ server: errMsg(error, 'Could not book the appointment') });
      setSubmitting(false);
    }
  };

  const err = k => errors[k] && <div className="form-error">⚠ {errors[k]}</div>;
  const available = docs.list.filter(d => d.available);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2 className="font-head font-bold mb-4" style={{ fontSize: 22 }}>Book Appointment</h2>
        {(errors.server || docs.error) && <div className="form-error mb-4">⚠ {errors.server || docs.error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Patient Name</label>
            <input className={`form-input${errors.patient ? ' error' : ''}`} value={form.patient} onChange={e => set('patient', e.target.value)} placeholder="Full name" autoFocus />
            {err('patient')}
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className={`form-input${errors.phone ? ' error' : ''}`} inputMode="numeric" maxLength={10} value={form.phone} onChange={e => set('phone', e.target.value.replace(/\D/g, ''))} placeholder="10-digit mobile" />
              {err('phone')}
            </div>
            <div className="form-group">
              <label className="form-label">Age</label>
              <input className={`form-input${errors.age ? ' error' : ''}`} type="number" min="0" max="120" value={form.age} onChange={e => set('age', e.target.value)} placeholder="Age" />
              {err('age')}
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Doctor</label>
              <select className={`form-select${errors.doctor ? ' error' : ''}`} value={form.doctor} onChange={e => set('doctor', e.target.value)}>
                <option value="">{docs.loading ? 'Loading doctors…' : 'Select Doctor'}</option>
                {available.map(d => <option key={d.id} value={d.name}>{d.name} – {d.specialty}</option>)}
              </select>
              {err('doctor')}
            </div>
            <div className="form-group">
              <label className="form-label">Visit type</label>
              <select className="form-select" value={form.type} onChange={e => set('type', e.target.value)}>
                {TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Date</label>
              <input className={`form-input${errors.date ? ' error' : ''}`} type="date" min={todayStr()} value={form.date} onChange={e => set('date', e.target.value)} />
              {err('date')}
            </div>
            <div className="form-group">
              <label className="form-label">Time Slot</label>
              <select className={`form-select${errors.slot ? ' error' : ''}`} value={form.slot} onChange={e => set('slot', e.target.value)}>
                <option value="">Select Slot</option>
                {SLOTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {err('slot')}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <textarea className="form-input" rows={2} maxLength={500} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Symptoms or remarks" />
          </div>
          <div className="flex gap-3" style={{ justifyContent: 'flex-end', paddingTop: 8 }}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Booking...' : 'Confirm Booking'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
