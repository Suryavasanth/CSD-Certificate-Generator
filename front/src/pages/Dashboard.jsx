// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import Ic from '../components/Ic';
import { api } from '../services/api';
import { avColor, initials, fmtDate } from '../utils/helpers';

const CertPreviewModal = ({ cert, onClose, onDownload, onSend }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  if (!cert) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth:680, width:'95vw' }} onClick={e => e.stopPropagation()}>
        <div className="modal-hd">
          <span className="modal-title">Certificate — {cert.certificate_id}</span>
          <button className="modal-close" onClick={onClose}><Ic n="x" s={14}/></button>
        </div>
        <div className="modal-body">
          {/* Stored PNG image */}
          <div style={{ background:'#f8fafc', borderRadius:10, overflow:'hidden', border:'1px solid var(--s200)', marginBottom:14, minHeight:160, position:'relative' }}>
            {cert.image_url ? (
              <>
                {!imgLoaded && <div style={{ position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center' }}><div className="spin" style={{ width:24,height:24,borderWidth:3 }}/></div>}
                <img src={cert.image_url} alt="Certificate" onLoad={() => setImgLoaded(true)} style={{ width:'100%', display: imgLoaded ? 'block' : 'none' }}/>
              </>
            ) : (
              <div style={{ padding:32, textAlign:'center', color:'var(--s400)' }}>
                <Ic n="image" s={32} c="var(--s300)"/>
                <p style={{ marginTop:8, fontSize:'.85rem' }}>No stored preview available</p>
              </div>
            )}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, background:'var(--s50)', borderRadius:10, padding:'14px 16px' }}>
            {[['Student', cert.student_name],['Email', cert.email],['Course', cert.course_name],['Date', fmtDate(cert.completion_date)]].map(([l,v]) => (
              <div key={l}>
                <div style={{ fontSize:'.72rem',fontWeight:700,color:'var(--s400)',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:3 }}>{l}</div>
                <div style={{ fontWeight:700 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-ft">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          {cert.email && <button className="btn btn-ghost" onClick={() => onSend(cert)}><Ic n="send" s={14}/> Send Email</button>}
          {cert.pdf_url && <button className="btn btn-primary" onClick={() => onDownload(cert)}><Ic n="download" s={14} c="#fff"/> Download PDF</button>}
        </div>
      </div>
    </div>
  );
};

const Dashboard = ({ setPage, addToast }) => {
  const [stats,       setStats]   = useState({ total_certs:0, emails_sent:0, active_templates:0, this_month:0, failed_emails:0 });
  const [recent,      setRecent]  = useState([]);
  const [loading,     setLoading] = useState(true);
  const [previewCert, setPreview] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const r = await api.stats();
        if (r.success) { setStats(r.stats); setRecent(r.recent || []); }
      } catch { /* offline */ }
      setLoading(false);
    })();
  }, []);

  const handleDownload = cert => {
    if (cert.pdf_url) window.open(cert.pdf_url, '_blank');
    else addToast('PDF not available.', 'info');
  };

  const handleSend = async cert => {
    try {
      const r = await api.sendCertEmail(cert.id);
      if (r.success) addToast(`Email sent to ${cert.email}`, 'success');
      else throw new Error(r.message);
    } catch (err) { addToast(err.message, 'error'); }
    setPreview(null);
  };

  const skeletonCells = (n) => Array(n).fill(0).map((_, i) => <td key={i}><div className="skeleton" style={{ height:16,width:'80%' }}/></td>);

  const statDefs = [
    { label:'Total Certificates',  key:'total_certs',       change:'+12%', up:true,  icon:'cert',     bg:'#e0f7fa', ic:'#0dbdc9' },
    { label:'Certificates Sent',   key:'emails_sent',       change:'+8%',  up:true,  icon:'send',     bg:'#fef3c7', ic:'#d97706' },
    { label:'Email Failures',      key:'failed_emails',     change:'',     up:false, icon:'alert',    bg:'#fee2e2', ic:'#dc2626' },
    { label:'Active Templates',    key:'active_templates',  change:'',     up:false, icon:'template', bg:'#ede9fe', ic:'#7c3aed' },
  ];

  return (
    <div>
      <CertPreviewModal cert={previewCert} onClose={() => setPreview(null)} onDownload={handleDownload} onSend={handleSend}/>
      <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:28 }}>
        <div>
          <h1 style={{ fontFamily:'Inter,sans-serif',fontSize:'1.5rem',fontWeight:900,color:'var(--s900)',marginBottom:4 }}>Welcome back, Cloud Space!</h1>
          <p style={{ color:'var(--s500)',fontSize:'.875rem' }}>Here's what is happening with your certificates today.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setPage('create')}><Ic n="plus" s={16} c="#fff"/> Create New Certificate</button>
      </div>

      <div className="stat-grid">
        {statDefs.map((s, i) => (
          <div key={i} className="stat-card" style={{ animationDelay:`${i*.08}s` }}>
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12 }}>
              <div className="stat-icon-wrap" style={{ background:s.bg }}><Ic n={s.icon} s={20} c={s.ic}/></div>
              {s.up && <span style={{ fontSize:'.75rem',fontWeight:700,color:'#16a34a' }}>↗ {s.change}</span>}
            </div>
            <div style={{ fontSize:'.8rem',color:'var(--s500)',fontWeight:500,marginBottom:4 }}>{s.label}</div>
            {loading
              ? <div className="skeleton" style={{ height:36,width:60 }}/>
              : <div style={{ fontFamily:'Inter,sans-serif',fontSize:'2rem',fontWeight:900,color:'var(--s900)',lineHeight:1 }}>{stats[s.key] ?? 0}</div>
            }
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ padding:'20px 24px 16px',display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:'1px solid var(--s100)' }}>
          <h3 style={{ fontFamily:'Inter,sans-serif',fontWeight:800,fontSize:'.975rem' }}>Recent Certificate Activity</h3>
          <button className="btn btn-sm" style={{ background:'none',border:'none',color:'var(--primary)',fontWeight:700,cursor:'pointer' }} onClick={() => setPage('certs')}>View all →</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Recipient</th><th>Course</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              {loading
                ? Array(5).fill(0).map((_,i) => <tr key={i}>{skeletonCells(5)}</tr>)
                : recent.length === 0
                  ? <tr><td colSpan="5" style={{ textAlign:'center',padding:40,color:'var(--s400)' }}>No certificates yet. <span style={{ color:'var(--primary)',cursor:'pointer',fontWeight:600 }} onClick={() => setPage('create')}>Create one →</span></td></tr>
                  : recent.map((c, i) => (
                    <tr key={c.id} style={{ animation:`fadeUp .4s ${.3+i*.06}s ease both`,opacity:0,animationFillMode:'both' }}>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                          <div className="init-av" style={{ background:avColor(c.student_name)+'22',color:avColor(c.student_name) }}>{initials(c.student_name)}</div>
                          <div>
                            <div style={{ fontWeight:700,fontSize:'.875rem' }}>{c.student_name}</div>
                            <div style={{ fontSize:'.75rem',color:'var(--s400)' }}>{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ maxWidth:180,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{c.course_name}</td>
                      <td><span className={`badge badge-${c.status}`}>{c.status?.toUpperCase()}</span></td>
                      <td style={{ color:'var(--s500)' }}>{fmtDate(c.completion_date)}</td>
                      <td><button className="btn btn-ghost btn-sm" onClick={() => setPreview(c)} title="Preview"><Ic n="eye" s={13}/></button></td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
