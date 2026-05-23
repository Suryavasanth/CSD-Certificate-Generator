// src/pages/LoginPage.jsx
import { useState } from 'react';
import Ic from '../components/Ic';
import { api } from '../services/api';
import { useApp } from '../contexts/AppContext';
import loginIllus from "../assets/Illustration.png" // ← place your image in src/assets/

const LoginPage = () => {
  const { login, addToast } = useApp();
  const [email,   setEmail]  = useState('admin.csd@gmail.com');
  const [pass,    setPass]   = useState('Admin@1234');
  const [showP,   setShowP]  = useState(false);
  const [loading, setLoad]   = useState(false);
  const [error,   setError]  = useState('');
  const [remember, setRemember] = useState(false);

  const submit = async () => {
    setError('');
    if (!email.includes('@')) { setError('Please enter a valid email address.'); return; }
    if (pass.length < 8)      { setError('Password must be at least 8 characters.'); return; }
    setLoad(true);
    try {
      const data = await api.login({ email, password: pass });
      if (!data.success) throw new Error(data.message);
      login(data.user, data.token);
      addToast(`Welcome back, ${data.user.name}! 👋`, 'success');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally { setLoad(false); }
  };

  return (
    <div className="login-wrap">

      {/* ── LEFT PANEL ─────────────────────────────────── */}
      <div className="login-left">
        <div className="login-left-inner">

          {/* Headline */}
          <div className="login-headline-block">
            <h1 className="login-headline">Streamlined Security.</h1>
            <p className="login-sub">
              Managing enterprise certificates with precision and ease.
              Welcome to the Cloud Space Designs internal gateway.
            </p>
          </div>

          {/* Illustration image */}
          <div className="login-illus-card">
            <img
              src={loginIllus}
              alt="illustration"
              style={{ width:'100%', height:'auto', display:'block' }}
            />
          </div>

        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────── */}
      <div className="login-right">
        <div className="login-form-wrap">

          {/* Brand */}
          <div className="login-brand">
            <div className="login-brand-icon">
              <Ic n="verified" s={18} c="#fff"/>
            </div>
            <span className="login-brand-name">Cloud Space Designs</span>
          </div>

          {/* Heading */}
          <h2 className="login-form-title">Welcome Back</h2>
          <p className="login-form-sub">Certificate Manager Internal Access</p>

          {/* Error */}
          {error && (
            <div className="err-banner">
              <Ic n="x" s={15} c="#dc2626"/>{error}
            </div>
          )}

          {/* Email */}
          <div className="form-row">
            <label className="form-label">Email address</label>
            <div className="input-wrap">
              <span className="input-left-icon"><Ic n="mail" s={16} c="#94a3b8"/></span>
              <input
                className="input-field input-field--icon-left"
                type="email"
                placeholder="name@cloudspacedesigns.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submit()}
              />
            </div>
          </div>

          {/* Password */}
          <div className="form-row">
            <label className="form-label">Password</label>
            <div className="input-wrap">
              <span className="input-left-icon"><Ic n="lock" s={16} c="#94a3b8"/></span>
              <input
                className="input-field input-field--icon-left"
                type={showP ? 'text' : 'password'}
                placeholder="••••••••"
                value={pass}
                onChange={e => setPass(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submit()}
              />
              <span className="input-right-icon" onClick={() => setShowP(p => !p)} style={{ cursor:'pointer' }}>
                <Ic n={showP ? 'eyeOff' : 'eye'} s={16} c="#94a3b8"/>
              </span>
            </div>
          </div>

          {/* Remember + Forgot */}
          <div className="login-meta-row">
            <label className="login-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                style={{ width:15, height:15, accentColor:'var(--primary)', cursor:'pointer' }}
              />
              <span>Remember device</span>
            </label>
            <span className="login-forgot">Forgot password?</span>
          </div>

          {/* Submit */}
          <button className="btn-signin" onClick={submit} disabled={loading}>
            {loading
              ? <><div className="spin" style={{ width:18, height:18, borderWidth:2 }}/> Signing in…</>
              : 'SIGN IN'
            }
          </button>

          {/* Footer */}
          <div className="login-footer">
            <Ic n="lock" s={13} c="#94a3b8"/>
            <span>AUTHORIZED ACCESS ONLY</span>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;