import { ErrorBanner } from '../components/StateMessage';
import { useAppointments, useDoctors, useInvoices } from '../hooks';
import { todayStr } from '../utils';
import { inr } from '../payments';

export default function AnalyticsPage() {
  const appts = useAppointments();
  const invoices = useInvoices();
  const docs = useDoctors();
  const today = todayStr();
  const all = appts.list;
  const live = all.filter(a => a.status !== 'cancelled');
  const loading = appts.loading || invoices.loading;
  const money = s => invoices.list.filter(i => i.status === s).reduce((t, i) => t + i.amount, 0);
  const byDoctor = docs.list.map(d => ({ name: d.name, n: live.filter(a => a.doctor === d.name).length }));
  const maxN = Math.max(1, ...byDoctor.map(d => d.n));
  const statuses = ['confirmed', 'waiting', 'in-progress', 'completed', 'cancelled'];

  const cards = [
    ['Total appointments', live.length], ['Today', live.filter(a => a.date === today).length],
    ['Completed', all.filter(a => a.status === 'completed').length], ['Cancelled', all.filter(a => a.status === 'cancelled').length],
  ];
  return (
    <div>
      <h2 className="font-head font-bold mb-6" style={{ fontSize: 26 }}>Analytics & Reports</h2>
      <ErrorBanner message={appts.error || invoices.error} onRetry={() => { appts.reload(); invoices.reload(); }} />
      <div className="grid-4 mb-6">
        {cards.map(([l, v]) => <div key={l} className="stat-card"><div className="stat-label">{l}</div><div className="stat-value">{loading ? '...' : v}</div></div>)}
      </div>
      <div className="grid-3 mb-6">
        <div className="stat-card"><div className="stat-label">Revenue collected</div><div className="stat-value">{loading ? '...' : inr(money('paid'))}</div></div>
        <div className="stat-card"><div className="stat-label">Outstanding</div><div className="stat-value">{loading ? '...' : inr(money('pending'))}</div></div>
        <div className="stat-card"><div className="stat-label">Unique patients</div><div className="stat-value">{loading ? '...' : new Set(live.map(a => `${a.patient.toLowerCase()}|${a.phone}`)).size}</div></div>
      </div>
      <div className="grid-2 gap-6">
        <div className="card">
          <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>Appointments by doctor</h3>
          {byDoctor.length === 0 ? <p className="text-sm text-muted">No data yet.</p> : byDoctor.map(d => (
            <div key={d.name} className="mb-4">
              <div className="flex justify-between text-sm"><span>{d.name}</span><span className="font-medium">{d.n}</span></div>
              <div className="progress-bar mt-1"><div className="progress-fill" style={{ width: `${(d.n / maxN) * 100}%` }} /></div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>Appointments by status</h3>
          {statuses.map(s => {
            const n = all.filter(a => a.status === s).length;
            return <div key={s} className="flex justify-between mb-3"><span className="text-sm" style={{ textTransform: 'capitalize' }}>{s}</span><span className="font-medium">{n}</span></div>;
          })}
        </div>
      </div>
    </div>
  );
}
