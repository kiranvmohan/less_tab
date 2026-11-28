import { useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/StateMessage';
import { useInvoices } from '../hooks';
import { badgeFor } from '../utils';
import { inr } from '../payments';

export default function BillingPage() {
  const nav = useNavigate();
  const inv = useInvoices();
  const sum = status => inv.list.filter(i => i.status === status).reduce((t, i) => t + i.amount, 0);
  const count = status => inv.list.filter(i => i.status === status).length;
  return (
    <div>
      <div className="mb-6">
        <h2 className="font-head font-bold" style={{ fontSize: 26 }}>Billing & Payments</h2>
        <p className="text-sm text-muted mt-1">Collect payments by UPI, net banking or card</p>
      </div>
      <ErrorBanner message={inv.error} onRetry={inv.reload} />
      <div className="grid-3 mb-6">
        <div className="stat-card"><div className="stat-label">Outstanding</div><div className="stat-value">{inr(sum('pending'))}</div><div className="stat-change down">{count('pending')} unpaid invoices</div></div>
        <div className="stat-card"><div className="stat-label">Collected</div><div className="stat-value">{inr(sum('paid'))}</div><div className="stat-change">{count('paid')} paid invoices</div></div>
        <div className="stat-card"><div className="stat-label">Total invoices</div><div className="stat-value">{inv.list.length}</div></div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Invoice</th><th>Patient</th><th>Service</th><th>Date</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {inv.loading ? <tr><td colSpan="7" className="text-center">Loading invoices…</td></tr>
              : inv.list.length === 0 ? <tr><td colSpan="7" className="text-center text-muted">No invoices yet. One is created when an appointment is booked.</td></tr>
              : inv.list.map(i => (
                <tr key={i.id}>
                  <td className="font-medium">{i.id}</td><td>{i.patient}</td><td className="text-muted text-sm">{i.desc}</td>
                  <td className="text-muted text-sm">{i.date}</td><td className="font-medium">{inr(i.amount)}</td>
                  <td><span className={`badge badge-${badgeFor(i.status)}`}>{i.status}</span></td>
                  <td>
                    {i.status === 'pending' && <button className="btn btn-primary btn-sm" onClick={() => nav(`/app/billing/pay/${i.id}`)}>💳 Pay now</button>}
                    {i.status === 'paid' && <span className="text-xs text-muted">{i.method} · {i.txn}</span>}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
