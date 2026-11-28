import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { inr, BANKS, DEMO_OTP } from '../payments';

const METHODS = [['upi', 'UPI'], ['netbanking', 'Net Banking'], ['card', 'Card']];

export default function CheckoutPage({ addToast }) {
  const { id } = useParams();
  const nav = useNavigate();
  const [inv, setInv] = useState(null);
  const [loadingInv, setLoadingInv] = useState(true);
  useEffect(() => {
    api.get(`/invoices/${id}`).then(r => setInv(r.data)).catch(() => {}).finally(() => setLoadingInv(false));
  }, [id]);
  const [step, setStep] = useState('method'); // method | processing | otp | done | failed
  const [method, setMethod] = useState('upi');
  const [vpa, setVpa] = useState('');
  const [bank, setBank] = useState('');
  const [otp, setOtp] = useState('');
  const [tries, setTries] = useState(0);
  const [secs, setSecs] = useState(30);
  const [err, setErr] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (step !== 'otp' || secs <= 0) return;
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, secs]);

  if (loadingInv) return <div className="skeleton" style={{ height: 200 }} />;
  if (!inv) return <div className="card"><p>Invoice not found.</p><button className="btn btn-ghost btn-sm mt-2" onClick={() => nav('/app/billing')}>← Back</button></div>;
  if (inv.status === 'cancelled') return <div className="card"><p>This invoice was cancelled and cannot be paid.</p><button className="btn btn-ghost btn-sm mt-2" onClick={() => nav('/app/billing')}>← Back</button></div>;
  if (inv.status === 'paid' && step === 'method') return <div className="card"><p>This invoice is already paid.</p><button className="btn btn-ghost btn-sm mt-2" onClick={() => nav('/app/billing')}>← Back</button></div>;

  const proceed = () => {
    if (method === 'upi' && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(vpa)) return setErr('Enter a valid UPI ID (e.g. name@bank)');
    if (method === 'netbanking' && !bank) return setErr('Select your bank');
    setErr(''); setStep('processing');
    setTimeout(() => { setStep('otp'); setSecs(30); setOtp(''); }, 1200);
  };
  const verify = () => {
    if (secs <= 0) return setErr('OTP expired. Please resend.');
    if (otp !== DEMO_OTP) {
      const n = tries + 1; setTries(n); setOtp('');
      if (n >= 3) { setStep('failed'); return; }
      return setErr(`Incorrect OTP. ${3 - n} attempt(s) left.`);
    }
    setErr(''); setStep('processing');
    setTimeout(async () => {
      try {
        const { data } = await api.post(`/invoices/${inv.id}/pay`, { method: METHODS.find(m => m[0] === method)[1] });
        setReceipt(data); setStep('done'); addToast('Payment successful', 'success');
      } catch (e) {
        setStep('otp'); setErr(e.response?.data?.message || 'Payment could not be recorded. Please try again.');
      }
    }, 1200);
  };

  return (
    <div>
      <button className="btn btn-ghost btn-sm mb-4" onClick={() => nav('/app/billing')}>← Billing</button>
      <div className="pay-grid">
        <div className="card">
          <div className="badge badge-amber mb-4">DEMO MODE — no real money moves. OTP is {DEMO_OTP}</div>
          {step === 'method' && (<>
            <h3 className="font-head font-bold mb-4" style={{ fontSize: 18 }}>Choose payment method</h3>
            <div className="flex gap-2 mb-4">{METHODS.map(([k, l]) => <button key={k} className={`btn btn-sm ${method === k ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMethod(k); setErr(''); }}>{l}</button>)}</div>
            {method === 'upi' && <div className="form-group mb-4"><label className="form-label">UPI ID</label><input className={`form-input${err ? ' error' : ''}`} value={vpa} onChange={e => setVpa(e.target.value)} placeholder="name@bank" /></div>}
            {method === 'netbanking' && <div className="form-group mb-4"><label className="form-label">Select bank</label><select className={`form-select${err ? ' error' : ''}`} value={bank} onChange={e => setBank(e.target.value)}><option value="">Choose bank</option>{BANKS.map(b => <option key={b}>{b}</option>)}</select></div>}
            {method === 'card' && <p className="text-sm text-muted mb-4">Card details are entered on the payment gateway's secure page, never in this app. This demo continues straight to OTP verification.</p>}
            {err && <div className="form-error mb-3">⚠ {err}</div>}
            <button className="btn btn-primary w-full" style={{ justifyContent: 'center' }} onClick={proceed}>🔒 Pay {inr(inv.amount)}</button>
          </>)}
          {step === 'processing' && <div className="text-center" style={{ padding: 40 }}><div className="loader" /><p className="text-sm text-muted mt-2">Contacting your bank… do not refresh</p></div>}
          {step === 'otp' && (<>
            <h3 className="font-head font-bold mb-2" style={{ fontSize: 18 }}>Verify OTP</h3>
            <p className="text-sm text-muted mb-4">A 6-digit code was sent to the mobile number ending 4821.</p>
            <input className={`form-input otp-input${err ? ' error' : ''}`} inputMode="numeric" maxLength={6} value={otp} autoFocus
              onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setErr(''); }} onKeyDown={e => e.key === 'Enter' && otp.length === 6 && verify()} placeholder="••••••" />
            {err && <div className="form-error mt-2">⚠ {err}</div>}
            <button className="btn btn-primary w-full mt-2" style={{ justifyContent: 'center' }} disabled={otp.length !== 6} onClick={verify}>Verify & Pay</button>
            <p className="text-xs text-muted mt-2 text-center">{secs > 0 ? `Resend OTP in ${secs}s` : <button className="btn btn-ghost btn-sm" onClick={() => { setSecs(30); setErr(''); addToast('OTP resent', 'info'); }}>Resend OTP</button>}</p>
          </>)}
          {step === 'done' && receipt && (<div className="text-center">
            <div style={{ fontSize: 44 }}>✅</div><h3 className="font-head font-bold" style={{ fontSize: 20 }}>Payment successful</h3>
            <p className="text-sm text-muted mt-1">{inr(receipt.amount)} paid via {receipt.method}</p>
            <p className="text-sm font-medium mt-2">Transaction ID: {receipt.txn}</p>
            <div className="flex gap-2 mt-2" style={{ justifyContent: 'center' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>🖨 Print receipt</button>
              <button className="btn btn-primary btn-sm" onClick={() => nav('/app/billing')}>Done</button></div></div>)}
          {step === 'failed' && (<div className="text-center">
            <div style={{ fontSize: 44 }}>❌</div><h3 className="font-head font-bold" style={{ fontSize: 20 }}>Payment failed</h3>
            <p className="text-sm text-muted mt-1">Too many incorrect OTP attempts. No amount was charged.</p>
            <button className="btn btn-primary btn-sm mt-2" onClick={() => { setStep('method'); setTries(0); setErr(''); }}>Try again</button></div>)}
        </div>
        <div className="card">
          <h3 className="font-head font-bold mb-4" style={{ fontSize: 16 }}>Order summary</h3>
          <div className="flex justify-between mb-2"><span className="text-muted text-sm">Invoice</span><span className="font-medium">{inv.id}</span></div>
          <div className="flex justify-between mb-2"><span className="text-muted text-sm">Patient</span><span>{inv.patient}</span></div>
          <div className="flex justify-between mb-2"><span className="text-muted text-sm">Service</span><span className="text-sm">{inv.desc}</span></div>
          <div className="divider" />
          <div className="flex justify-between"><span className="font-medium">Total</span><span className="font-head font-bold" style={{ fontSize: 22 }}>{inr(inv.amount)}</span></div>
        </div>
      </div>
    </div>
  );
}
