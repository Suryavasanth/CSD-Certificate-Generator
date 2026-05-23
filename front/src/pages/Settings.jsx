// src/pages/Settings.jsx
import { useState, useEffect, useRef } from 'react';
import Ic from '../components/Ic';
import { api } from '../services/api';
import { useApp } from '../contexts/AppContext';

const Settings = ({ addToast }) => {
  const { user, darkMode, setDarkMode, settings, refreshSettings } = useApp();

  const [tog, setTog] = useState({ sync:true, notif:true, auto:false, archive:true, numFormat:false });
  const [pw,  setPw]  = useState({ current:'', newPw:'', confirm:'' });
  const [profile, setProfile] = useState({ firstName:'', lastName:'', email:'' });
  const [company, setCompany] = useState({ company_name:'', company_email:'', address:'', website:'', phone:'' });
  const [logoFile, setLogoFile] = useState(null);
  const [logoSrc,  setLogoSrc]  = useState(null);
  const [sigFile,  setSigFile]  = useState(null);
  const [sigSrc,   setSigSrc]   = useState(null);
  const [saving,   setSaving]   = useState(false);
  const [showEmailVerify, setShowEV] = useState(false);
  const [emailVerifyPw,   setEmailVPw] = useState('');

  const logoRef = useRef();
  const sigRef  = useRef();

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ');
      setProfile({ firstName: parts[0] || '', lastName: parts.slice(1).join(' ') || '', email: user.email || '' });
    }
  }, [user]);

  useEffect(() => {
    if (settings) {
      setCompany({
        company_name:  settings.company_name  || '',
        company_email: settings.company_email || '',
        address:       settings.address       || '',
        website:       settings.website       || '',
        phone:         settings.phone         || '',
      });
      if (settings.company_logo_url)      setLogoSrc(settings.company_logo_url);
      if (settings.default_signature_url) setSigSrc(settings.default_signature_url);
    }
  }, [settings]);

  const readFile = (file, cb) => { const r = new FileReader(); r.onload = e => cb(e.target.result); r.readAsDataURL(file); };
  const t = k => setTog(p => ({ ...p, [k]:!p[k] }));

  const changePassword = async () => {
    if (pw.newPw !== pw.confirm) { addToast('Passwords do not match.', 'error'); return; }
    if (pw.newPw.length < 8)    { addToast('Password must be 8+ characters.', 'error'); return; }
    if (!pw.current)            { addToast('Current password required.', 'error'); return; }
    try {
      const r = await api.changePassword({ currentPassword: pw.current, newPassword: pw.newPw });
      if (!r.success) throw new Error(r.message);
      addToast('Password changed successfully!', 'success');
      setPw({ current:'', newPw:'', confirm:'' });
    } catch (err) { addToast(err.message, 'error'); }
  };

  const saveCompany = async () => {
    setSaving(true);
    try {
      const form = new FormData();
      Object.entries(company).forEach(([k, v]) => { if (v) form.append(k, v); });
      if (logoFile) form.append('company_logo',      logoFile);
      if (sigFile)  form.append('default_signature', sigFile);
      const r = await api.updateSettings(form);
      if (!r.success) throw new Error(r.message);
      await refreshSettings();
      addToast('Company settings saved!', 'success');
    } catch (err) { addToast(err.message, 'error'); }
    setSaving(false);
  };

  const saveProfile = async () => {
    if (showEmailVerify && !emailVerifyPw) { addToast('Please enter your current password to change email.', 'error'); return; }
    try {
      const body = { name: `${profile.firstName} ${profile.lastName}`.trim() };
      if (showEmailVerify) { body.email = profile.email; body.currentPassword = emailVerifyPw; }
      const r = await api.updateProfile(body);
      if (!r.success) throw new Error(r.message);
      addToast('Profile saved successfully!', 'success');
      setShowEV(false); setEmailVPw('');
      
    } catch (err) { addToast(err.message, 'error'); }
  };

  return (
    <div>
      <div className="page-hd">
        <div><h1 className="page-title">Settings</h1><p className="page-sub">Manage your profile, branding, and system preferences.</p></div>
      </div>
      <div className="settings-grid">
        <div>
          {/* Profile */}
          <div className="settings-sec" style={{ marginBottom:20 }}>
            <div className="settings-sec-hd"><Ic n="user" s={18} c="var(--primary)"/><span className="settings-sec-title">Profile Settings</span></div>
            <div style={{ padding:'20px 24px' }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:16 }}>
                <div><label className="field-lbl">First Name</label><input className="form-input" value={profile.firstName} onChange={e => setProfile(p => ({ ...p, firstName: e.target.value }))}/></div>
                <div><label className="field-lbl">Last Name</label><input className="form-input" value={profile.lastName} onChange={e => setProfile(p => ({ ...p, lastName: e.target.value }))}/></div>
              </div>
              <div style={{ marginBottom: showEmailVerify ? 16 : 0 }}>
                <label className="field-lbl">Email Address</label>
                <input className="form-input" value={profile.email} onChange={e => { setProfile(p => ({ ...p, email: e.target.value })); setShowEV(e.target.value !== user?.email); }}/>
                {showEmailVerify && <div style={{ fontSize:'.75rem',color:'var(--amber)',marginTop:5,display:'flex',alignItems:'center',gap:4 }}><Ic n="alert" s={13} c="var(--amber)"/> Email change requires password verification</div>}
              </div>
              {showEmailVerify && (
                <div style={{ marginTop:12 }}><label className="field-lbl">Current Password (to confirm email change)</label><input className="form-input" type="password" placeholder="Enter current password" value={emailVerifyPw} onChange={e => setEmailVPw(e.target.value)}/></div>
              )}
              <button className="btn btn-primary btn-sm" style={{ marginTop:16 }} onClick={saveProfile}><Ic n="check" s={14} c="#fff"/> Save Profile</button>
            </div>
          </div>
          {/* Change Password */}
          <div className="settings-sec">
            <div className="settings-sec-hd"><Ic n="shield" s={18} c="var(--primary)"/><span className="settings-sec-title">Change Password</span></div>
            <div style={{ padding:'20px 24px' }}>
              <div style={{ marginBottom:14 }}><label className="field-lbl">Current Password</label><input className="form-input" type="password" value={pw.current} onChange={e => setPw(p => ({ ...p, current: e.target.value }))}/></div>
              <div style={{ marginBottom:14 }}><label className="field-lbl">New Password</label><input className="form-input" type="password" value={pw.newPw} onChange={e => setPw(p => ({ ...p, newPw: e.target.value }))}/></div>
              <div style={{ marginBottom:18 }}><label className="field-lbl">Confirm New Password</label><input className="form-input" type="password" value={pw.confirm} onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))}/></div>
              <button className="btn btn-primary btn-sm" onClick={changePassword}><Ic n="check" s={14} c="#fff"/> Update Password</button>
            </div>
          </div>
        </div>

        <div>
          {/* Company Branding */}
          <div className="settings-sec" style={{ marginBottom:20 }}>
            <div className="settings-sec-hd"><Ic n="building" s={18} c="var(--primary)"/><span className="settings-sec-title">Company Settings</span></div>
            <div style={{ padding:'20px 24px' }}>
              <div style={{ marginBottom:14 }}><label className="field-lbl">Company Name</label><input className="form-input" value={company.company_name} onChange={e => setCompany(p => ({ ...p, company_name: e.target.value }))}/></div>
              <div style={{ marginBottom:14 }}><label className="field-lbl">Company Email</label><input className="form-input" type="email" value={company.company_email} onChange={e => setCompany(p => ({ ...p, company_email: e.target.value }))}/></div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14 }}>
                <div><label className="field-lbl">Website</label><input className="form-input" placeholder="https://..." value={company.website} onChange={e => setCompany(p => ({ ...p, website: e.target.value }))}/></div>
                <div><label className="field-lbl">Phone</label><input className="form-input" placeholder="+1 234 567 890" value={company.phone} onChange={e => setCompany(p => ({ ...p, phone: e.target.value }))}/></div>
              </div>
              <div style={{ marginBottom:16 }}><label className="field-lbl">Address</label><input className="form-input" placeholder="123 Main St, City, Country" value={company.address} onChange={e => setCompany(p => ({ ...p, address: e.target.value }))}/></div>

              {/* Logo & Signature uploads */}
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:16 }}>
                {[
                  { label:'Company Logo', ref_: logoRef, src: logoSrc, setFile: setLogoFile, setSrc: setLogoSrc, hint:'SVG, PNG or JPG' },
                  { label:'Default Signature', ref_: sigRef, src: sigSrc, setFile: setSigFile, setSrc: setSigSrc, hint:'Transparent PNG recommended' },
                ].map(({ label, ref_, src, setFile, setSrc, hint }) => (
                  <div key={label}>
                    <label className="field-lbl">{label}</label>
                    <div className="upload-slot" style={{ padding:'18px 14px',minHeight:0 }} onClick={() => ref_.current.click()}>
                      {src
                        ? <img src={src} alt={label} style={{ width:48,height:48,objectFit:'contain',marginBottom:8,borderRadius:6 }}/>
                        : <div className="upload-slot-icon" style={{ width:40,height:40,marginBottom:8 }}><Ic n="upload" s={16} c="var(--s500)"/></div>
                      }
                      <div style={{ fontWeight:600,fontSize:'.78rem',color:'var(--s600)',marginBottom:2 }}>{src ? 'Change' : 'Upload'}</div>
                      <div style={{ fontSize:'.7rem',color:'var(--s400)',textAlign:'center' }}>{hint}</div>
                      <input ref={ref_} type="file" accept="image/*" style={{ display:'none' }} onChange={e => { const f=e.target.files[0]; if(f) { setFile(f); readFile(f, setSrc); } }}/>
                    </div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary btn-sm" onClick={saveCompany} disabled={saving}><Ic n="check" s={14} c="#fff"/> {saving ? 'Saving…' : 'Save Company Settings'}</button>
            </div>
          </div>

          {/* System Preferences */}
          <div className="settings-sec">
            <div className="settings-sec-hd"><Ic n="settings" s={18} c="var(--primary)"/><span className="settings-sec-title">System Preferences</span></div>
            <div className="settings-row">
              <div>
                <div style={{ fontSize:'.875rem',fontWeight:600 }}>Dark Mode</div>
                <div style={{ fontSize:'.78rem',color:'var(--s400)',marginTop:2 }}>Switch entire website to dark theme</div>
              </div>
              <div className={`toggle-wrap ${darkMode?'on':'off'}`} onClick={() => setDarkMode(d => !d)}><div className="toggle-thumb"/></div>
            </div>
            {[
              { k:'sync',      label:'Real-time Sync',         desc:'Sync changes across devices automatically' },
              { k:'notif',     label:'Email Notifications',     desc:'Receive project updates via email' },
              { k:'auto',      label:'Auto-send Emails',        desc:'Send certificate automatically on generation' },
              { k:'archive',   label:'Archive PDFs',            desc:'Keep copies of all generated PDFs' },
              { k:'numFormat', label:'Custom Cert Numbering',   desc:'Use custom certificate numbering format' },
            ].map(r => (
              <div key={r.k} className="settings-row">
                <div><div style={{ fontSize:'.875rem',fontWeight:600 }}>{r.label}</div><div style={{ fontSize:'.78rem',color:'var(--s400)',marginTop:2 }}>{r.desc}</div></div>
                <div className={`toggle-wrap ${tog[r.k]?'on':'off'}`} onClick={() => t(r.k)}><div className="toggle-thumb"/></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
