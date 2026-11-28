import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const FEATURES = [
  { icon: '📅', title: 'Smart Scheduling', desc: 'Real-time doctor availability and slot booking that prevents double-bookings.' },
  { icon: '⏱️', title: 'Queue Management', desc: 'Live tokens and waiting status so reception always knows who is next.' },
  { icon: '💳', title: 'Billing & Online Payments', desc: 'Invoices with UPI, net banking and card payments, bank OTP verification and e-receipts.' },
  { icon: '🩺', title: 'Doctor Dashboards', desc: 'Each doctor gets a personal schedule, patient list and pending reports.' },
  { icon: '📋', title: 'Patient Records', desc: 'Visit history, prescriptions and reports organised in one patient file.' },
  { icon: '🔒', title: 'Role-Based Access', desc: 'Every user sees only what their role needs, over encrypted connections.' },
];
const ROLES = [
  ['🛡️', 'Clinic Admin', ['Oversee all appointments', 'Manage doctors and staff', 'Track billing and collections']],
  ['🩺', 'Doctors', ['Personal daily schedule', 'Patient list and charts', 'Pending reports at a glance']],
  ['💁', 'Reception', ['Quick booking and check-in', 'Live appointment queue', 'Collect and record payments']],
];
const STEPS = [
  ['1', 'Add doctors & schedules', 'Set up your team, specialties and available slots.'],
  ['2', 'Invite your staff', 'Give admins, doctors and reception their own dashboards.'],
  ['3', 'Book and bill in minutes', 'Reception books visits and collects payments online.'],
  ['4', 'Run the day from one screen', 'Queue, records and billing stay in sync.'],
];
// EDIT: sample pricing. Replace with your real plans before publishing.
const PLANS = [
  { name: 'Starter', price: '₹1,999', per: '/month', for: 'Small clinics, up to 2 doctors', items: ['Appointments & scheduling', 'Patient records', 'Email support'] },
  { name: 'Clinic', price: '₹4,999', per: '/month', for: 'Growing clinics, up to 10 doctors', items: ['Everything in Starter', 'Online payments', 'Doctor dashboards', 'Queue management'], popular: true },
  { name: 'Hospital', price: 'Custom', per: '', for: 'Multi-branch & large teams', items: ['Everything in Clinic', 'Multiple branches', 'Priority support', 'Custom onboarding'] },
];
const STATS = [['4', 'Role-based dashboards'], ['3', 'Payment methods'], ['Live', 'Appointment queue'], ['0', 'Paper registers']];

function DemoForm() {
  const [f, setF] = useState({ clinic: '', name: '', phone: '', email: '', doctors: '1-2' });
  const [err, setErr] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | sent | failed
  const set = (k, v) => { setF(p => ({ ...p, [k]: v })); setErr(p => ({ ...p, [k]: '' })); };
  const submit = async () => {
    const e = {};
    if (!f.clinic.trim()) e.clinic = 'Clinic name is required';
    if (!f.name.trim()) e.name = 'Your name is required';
    if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit mobile number';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    setErr(e);
    if (Object.keys(e).length) return;
    setState('sending');
    try { await api.post('/demo-requests', f); setState('sent'); } catch { setState('failed'); }
  };
  if (state === 'sent') return <div className="card text-center"><div style={{ fontSize: 40 }}>✅</div><h3 className="font-head font-bold mt-2" style={{ fontSize: 20 }}>Thank you!</h3><p className="text-sm text-muted mt-1">We have received your request and will contact you soon.</p></div>;
  const field = (k, label, ph, extra = {}) => (
    <div className="form-group"><label className="form-label">{label}</label>
      <input className={`form-input${err[k] ? ' error' : ''}`} value={f[k]} placeholder={ph} onChange={e => set(k, extra.digits ? e.target.value.replace(/\D/g, '') : e.target.value)} {...(extra.digits ? { inputMode: 'numeric', maxLength: 10 } : {})} />
      {err[k] && <div className="form-error">⚠ {err[k]}</div>}</div>);
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {field('clinic', 'Clinic name', 'e.g. City Care Clinic')}
      {field('name', 'Your name', 'Full name')}
      <div className="grid-2">{field('phone', 'Mobile', '10-digit number', { digits: true })}{field('email', 'Email', 'you@clinic.in')}</div>
      <div className="form-group"><label className="form-label">Number of doctors</label>
        <select className="form-select" value={f.doctors} onChange={e => set('doctors', e.target.value)}><option>1-2</option><option>3-10</option><option>11-25</option><option>25+</option></select></div>
      {state === 'failed' && <div className="form-error">⚠ Could not send your request. Please try again or email hello@yourclinic.in</div>}
      <button className="btn btn-primary w-full" style={{ justifyContent: 'center' }} disabled={state === 'sending'} onClick={submit}>{state === 'sending' ? 'Sending…' : 'Request a Demo →'}</button>
    </div>
  );
}

export default function HomePage({ onGoToLogin }) {
  return (
    <div>
      <div className="hero">
        <nav className="hero-nav">
          <Link to="/" className="hero-nav-logo" style={{ textDecoration: 'none' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>⚕️ LessTab</Link>
          <div className="hero-nav-links">
            <a className="hero-nav-link" href="#features">Features</a>
            <a className="hero-nav-link" href="#roles">For your team</a>
            <a className="hero-nav-link" href="#pricing">Pricing</a>
            <a className="hero-nav-link" href="#demo">Contact</a>
            <button className="btn btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.2)' }} onClick={onGoToLogin}>Sign in</button>
            <a className="btn btn-primary" href="#demo">Request a Demo →</a>
          </div>
        </nav>
        <div className="hero-body">
          <div className="hero-eyebrow"><span>●</span> Next-gen clinic management</div>
          <h1 className="hero-h1">Run your clinic<br /><span>without the paperwork</span></h1>
          <p className="hero-sub">Appointments, patient records, billing and online payments — one elegant platform for your whole care team.</p>
          <div className="hero-cta">
            <a className="btn btn-primary" style={{ fontSize: 16, padding: '14px 32px' }} href="#demo">Request a Demo →</a>
            <button className="btn btn-ghost" style={{ fontSize: 16, padding: '14px 32px', color: 'rgba(255,255,255,.75)', borderColor: 'rgba(255,255,255,.2)' }} onClick={onGoToLogin}>Try the live demo ▷</button>
          </div>
          <div className="hero-stats">
            {STATS.map(([n, l]) => <div key={l} style={{ textAlign: 'center' }}><div className="hero-stat-num">{n}</div><div className="hero-stat-label">{l}</div></div>)}
          </div>
        </div>
      </div>

      <div className="features-section" id="features">
        <div className="home-inner">
          <div className="section-label">Platform Features</div>
          <div className="section-title">Everything your clinic needs</div>
          <div className="features-grid">
            {FEATURES.map(f => <div key={f.title} className="feature-card"><div className="feature-icon">{f.icon}</div><div className="feature-title">{f.title}</div><div className="feature-desc">{f.desc}</div></div>)}
          </div>
        </div>
      </div>

      <div className="home-section home-alt" id="roles">
        <div className="home-inner">
          <div className="section-label">Built for every role</div>
          <div className="section-title">One system, the right view for everyone</div>
          <div className="home-grid">
            {ROLES.map(([i, t, pts]) => (
              <div key={t} className="home-step"><div style={{ fontSize: 28 }}>{i}</div><div className="feature-title mt-1">{t}</div>
                <ul className="home-list">{pts.map(p => <li key={p}>{p}</li>)}</ul></div>
            ))}
          </div>
        </div>
      </div>

      <div className="home-section" id="how">
        <div className="home-inner">
          <div className="section-label">How it works</div>
          <div className="section-title">Up and running in four steps</div>
          <div className="home-grid">
            {STEPS.map(([n, t, d]) => <div key={n} className="home-step"><div className="home-step-n">{n}</div><div className="feature-title">{t}</div><div className="feature-desc">{d}</div></div>)}
          </div>
        </div>
      </div>

      <div className="home-section home-alt" id="pricing">
        <div className="home-inner">
          <div className="section-label">Pricing</div>
          <div className="section-title">Simple plans that grow with you</div>
          <div className="home-grid">
            {PLANS.map(p => (
              <div key={p.name} className={`home-step price-card${p.popular ? ' price-popular' : ''}`}>
                {p.popular && <span className="badge badge-green">Most popular</span>}
                <div className="feature-title mt-1">{p.name}</div>
                <div><span className="font-head font-bold" style={{ fontSize: 32 }}>{p.price}</span><span className="text-sm text-muted">{p.per}</span></div>
                <p className="text-sm text-muted mb-3">{p.for}</p>
                <ul className="home-list">{p.items.map(i => <li key={i}>{i}</li>)}</ul>
                <a className={`btn w-full ${p.popular ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'center', marginTop: 16 }} href="#demo">Get started</a>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="home-section" id="demo">
        <div className="home-inner home-demo">
          <div>
            <div className="section-label">Request a demo</div>
            <div className="section-title" style={{ textAlign: 'left' }}>See LessTab in action</div>
            <p className="text-muted">Tell us about your clinic and we will walk you through the platform. Prefer to explore yourself? Open the live demo and sign in with any email and a 6-character password.</p>
            <button className="btn btn-ghost mt-2" onClick={onGoToLogin}>Open live demo ▷</button>
          </div>
          <DemoForm />
        </div>
      </div>

      <footer className="home-footer">
        <div className="home-inner home-foot-grid">
          <div><div className="hero-nav-logo">⚕️ LessTab</div><p className="text-sm" style={{ opacity: .6, marginTop: 8 }}>Clinic management software.</p></div>
          <div><div className="font-medium mb-2">Contact</div><p className="text-sm" style={{ opacity: .6 }}>Your company address here<br />+91 00000 00000<br />hello@yourclinic.in</p></div>
          <div><div className="font-medium mb-2">Product</div><p className="text-sm" style={{ opacity: .6 }}><a href="#features" style={{ color: 'inherit' }}>Features</a><br /><a href="#pricing" style={{ color: 'inherit' }}>Pricing</a><br /><a href="#demo" style={{ color: 'inherit' }}>Request a demo</a></p></div>
        </div>
        <p className="text-xs text-center" style={{ opacity: .4, marginTop: 28 }}>© {new Date().getFullYear()} LessTab EMR. All rights reserved.</p>
      </footer>
    </div>
  );
}
