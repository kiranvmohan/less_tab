import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import api from '../api';

export default function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email:'', password:'' });
  const [role, setRole] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const roles = [
    { id:'Super Admin', label:'Super Admin', icon:'🛡️', desc:'Full system access', color:'#f59e0b' },
    { id:'Doctor', label:'Doctor', icon:'🩺', desc:'Patient & schedule', color:'#00c9a7' },
    { id:'Receptionist', label:'Receptionist', icon:'💁', desc:'Booking & desk', color:'#60a5fa' },
  ];

  const validate = () => {
    const e = {};
    if (!form.email.includes('@')) e.email = 'Enter a valid email address';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (!role) e.role = 'Please select your role';
    setErrors(e); return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email: form.email.trim(), password: form.password, role });
      onLogin(data.user.role, data.token, data.user.name);
    } catch (err) {
      const msg = err.response?.data?.message || 'Cannot reach the server. Is the backend running?';
      setErrors({ password: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{minHeight:'100vh',background:'var(--bg-dark)',display:'flex',alignItems:'center',justifyContent:'center',padding:20,position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(0,201,167,.07) 0%, transparent 70%)',pointerEvents:'none'}}/>
      <div style={{width:'100%',maxWidth:460,position:'relative',zIndex:1}}>
        <Link to="/" style={{color:'rgba(255,255,255,.6)',fontSize:14,textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6,marginBottom:20}}><Icon name="chevronLeft" size={16}/>Back to home</Link>
        <Link to="/" title="Go to home page" style={{textAlign:'center',marginBottom:36,display:'block',textDecoration:'none'}}>
          <div style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:52,height:52,background:'rgba(0,201,167,.12)',borderRadius:16,marginBottom:14,border:'1px solid rgba(0,201,167,.25)'}}>
            <span style={{fontSize:24}}>⚕️</span>
          </div>
          <h1 className="font-head font-bold" style={{fontSize:30,color:'#fff',letterSpacing:'-.02em'}}>LessTab EMR</h1>
          <p style={{color:'rgba(255,255,255,.45)',fontSize:14,marginTop:6}}>Healthcare Management Platform</p>
        </Link>

        <div style={{background:'rgba(255,255,255,.04)',border:'1px solid rgba(255,255,255,.1)',borderRadius:20,padding:32}}>
          <h2 style={{color:'#fff',fontSize:18,fontWeight:600,marginBottom:4,fontFamily:'var(--font-head)'}}>Sign in</h2>
          <p style={{color:'rgba(255,255,255,.4)',fontSize:13,marginBottom:24}}>Choose your role to continue</p>

          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:20}}>
            {roles.map(r=>(
              <div key={r.id} onClick={()=>{setRole(r.id);setErrors(p=>({...p,role:''}));}}
                style={{border:`2px solid ${role===r.id?r.color:'rgba(255,255,255,.1)'}`,borderRadius:12,padding:'12px 8px',cursor:'pointer',textAlign:'center',background:role===r.id?`${r.color}15`:'transparent',transition:'all .2s'}}>
                <div style={{fontSize:20,marginBottom:4}}>{r.icon}</div>
                <div style={{fontSize:13,fontWeight:500,color: role===r.id?r.color:'rgba(255,255,255,.75)'}}>{r.label}</div>
                <div style={{fontSize:11,color:'rgba(255,255,255,.35)',marginTop:2}}>{r.desc}</div>
              </div>
            ))}
          </div>
          {errors.role && <div className="form-error mb-3">⚠ {errors.role}</div>}

          <div style={{display:'flex',flexDirection:'column',gap:14}}>
            <div className="form-group">
              <label className="form-label" style={{color:'rgba(255,255,255,.55)'}}>Email</label>
              <input value={form.email} onChange={e=>{setForm(p=>({...p,email:e.target.value}));setErrors(p=>({...p,email:''}));}}
                className={`form-input${errors.email?' error':''}`} placeholder="doctor@lesstab.in" onKeyDown={e=>e.key==='Enter'&&handleLogin()}
                style={{background:'rgba(255,255,255,.06)',border:`1.5px solid ${errors.email?'var(--accent-red)':'rgba(255,255,255,.12)'}`,color:'#fff'}}/>
              {errors.email && <div className="form-error">⚠ {errors.email}</div>}
            </div>
            <div className="form-group">
              <label className="form-label" style={{color:'rgba(255,255,255,.55)'}}>Password</label>
              <div style={{position:'relative'}}>
                <input value={form.password} onChange={e=>{setForm(p=>({...p,password:e.target.value}));setErrors(p=>({...p,password:''}));}}
                  type={showPass?'text':'password'} className={`form-input${errors.password?' error':''}`} placeholder="••••••••"
                  style={{background:'rgba(255,255,255,.06)',border:`1.5px solid ${errors.password?'var(--accent-red)':'rgba(255,255,255,.12)'}`,color:'#fff',paddingRight:44}}
                  onKeyDown={e=>e.key==='Enter'&&handleLogin()}/>
                <button onClick={()=>setShowPass(!showPass)} style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',cursor:'pointer',color:'rgba(255,255,255,.4)',lineHeight:0}}>
                  <Icon name="eye" size={16}/>
                </button>
              </div>
              {errors.password && <div className="form-error">⚠ {errors.password}</div>}
            </div>

            <button className="btn btn-primary w-full" onClick={handleLogin} disabled={loading} style={{marginTop:6,justifyContent:'center',height:44,fontSize:15}}>
              {loading ? <><div className="loader" style={{width:16,height:16,borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Signing in...</> : 'Sign In →'}
            </button>
          </div>

          <div style={{marginTop:20,padding:'12px 16px',background:'rgba(0,201,167,.08)',borderRadius:8,border:'1px solid rgba(0,201,167,.15)'}}>
            <p style={{color:'rgba(255,255,255,.5)',fontSize:12,textAlign:'center'}}>{import.meta.env.DEV || import.meta.env.VITE_DEMO === 'true' ? 'Demo accounts (sample data only): admin@lesstab.in · doctor@lesstab.in · reception@lesstab.in — password Lesstab@123' : 'Sign in with your clinic account'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}