import { useState } from 'react';
import Icon from '../components/Icon';
import AppointmentForm from '../components/AppointmentForm';
import { ErrorBanner } from '../components/StateMessage';
import { useDoctors } from '../hooks';
import { initials } from '../utils';

export default function BookingPage({ addToast }) {
  const docs = useDoctors();
  const [showForm, setShowForm] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState('');

  return (
    <div>
      {showForm && (
        <AppointmentForm
          onClose={() => setShowForm(false)}
          prefillDoctor={selectedDoc}
          onSuccess={() => { setShowForm(false); addToast('Appointment booked successfully!', 'success'); }}
        />
      )}
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-head font-bold" style={{ fontSize: 26 }}>Book Appointment</h2>
      </div>
      <ErrorBanner message={docs.error} onRetry={docs.reload} />
      <div className="grid-2 mb-6">
        {docs.loading ? <div className="skeleton" style={{ height: 180, width: '100%', gridColumn: '1 / -1' }} />
          : docs.list.length === 0 ? <p className="text-muted text-sm">No doctors found. Ask the admin to add doctors.</p>
          : docs.list.map(doc => (
            <div key={doc.id} className="doc-card">
              <div className="flex items-center gap-3">
                <div className="doc-avatar" style={{ width: 52, height: 52 }}>{doc.avatar || initials(doc.name)}</div>
                <div style={{ flex: 1 }}>
                  <div className="font-head font-bold" style={{ fontSize: 16 }}>{doc.name}</div>
                  <div className="text-sm text-muted">{doc.specialty}</div>
                </div>
                <span className={`badge badge-${doc.available ? 'green' : 'red'}`}>{doc.available ? 'Available' : 'Away'}</span>
              </div>
              <div className="flex gap-3 text-sm text-muted">
                <span>★ {doc.rating}</span><span>·</span><span>{(doc.patients || 0).toLocaleString()} patients</span><span>·</span><span>₹{doc.fee}</span>
              </div>
              <button className={`btn w-full ${doc.available ? 'btn-primary' : 'btn-ghost'}`} disabled={!doc.available}
                onClick={() => { setSelectedDoc(doc.name); setShowForm(true); }}>
                {doc.available ? <><Icon name="calendar" size={15} />Book Appointment</> : 'Not Available Today'}
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
