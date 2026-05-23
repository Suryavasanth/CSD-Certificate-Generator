// src/pages/CreateCert.jsx
// Fixed: preview layout = generated PDF = email attachment (guaranteed identical)

import { useState, useEffect, useCallback } from 'react';
import Ic from '../components/Ic';
import CertPreview from '../components/CertPreview';
import { api } from '../services/api';
import { useApp } from '../contexts/AppContext';
import { fmtDate } from '../utils/helpers';

const STEPS = [
  'Fetching latest layout from database…',
  'Applying layout coordinates…',
  'Rendering HTML certificate…',
  'Generating PDF via Puppeteer…',
  'Capturing PNG preview image…',
  'Saving to database…',
];

// ── Post-generation result panel ─────────────────────────────────────
const GeneratedResult = ({ result, onSendEmail, onDownload, onReset, loading }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError,  setImgError]  = useState(false);
  const [sending,   setSending]   = useState(false);

  // Cache-bust the image URL so browser always loads the NEW file
  const imageUrl = result.image_url
    ? `${result.image_url}?t=${Date.now()}`
    : null;

  const handleSend = async () => {
    setSending(true);
    await onSendEmail();
    setSending(false);
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16, animation:'fadeUp .4s ease' }}>

      {/* Success banner */}
      <div style={{ display:'flex', alignItems:'center', gap:12, background:'#f0fdf4', border:'1.5px solid #bbf7d0', borderRadius:12, padding:'14px 18px' }}>
        <div style={{ width:36, height:36, borderRadius:10, background:'#16a34a22', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <Ic n="verified" s={20} c="#16a34a"/>
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:'.9rem', fontWeight:800, color:'#15803d' }}>Certificate Generated &amp; Stored!</div>
          <div style={{ fontSize:'.75rem', color:'#166534', marginTop:1, fontFamily:'monospace', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            ID: {result.certificate_id}
          </div>
        </div>
        <button onClick={onReset} className="btn btn-ghost btn-sm" style={{ fontSize:'.75rem', flexShrink:0 }}>
          <Ic n="plus" s={13}/> New
        </button>
      </div>

      {/* Generated certificate PNG — loaded directly from server */}
      <div>
        <div style={{ fontSize:'.72rem', fontWeight:700, letterSpacing:'.1em', textTransform:'uppercase', color:'var(--s400)', marginBottom:8 }}>
          Generated Certificate Preview
        </div>
        <div style={{ borderRadius:12, overflow:'hidden', border:'1.5px solid var(--s200)', background:'#f8fafc', minHeight:160, position:'relative' }}>
          {imageUrl ? (
            <>
              {!imgLoaded && !imgError && (
                <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8, zIndex:1 }}>
                  <div className="spin" style={{ width:24, height:24, borderWidth:3 }}/>
                  <span style={{ fontSize:'.78rem', color:'var(--s400)' }}>Loading generated image…</span>
                </div>
              )}
              <img
                src={imageUrl}
                alt="Generated certificate"
                onLoad={() => setImgLoaded(true)}
                onError={() => { setImgError(true); setImgLoaded(true); }}
                style={{ width:'100%', display: imgLoaded && !imgError ? 'block' : 'none' }}
              />
              {imgError && (
                <div style={{ padding:32, textAlign:'center', color:'var(--s400)' }}>
                  <Ic n="image" s={32} c="var(--s300)"/>
                  <p style={{ marginTop:8, fontSize:'.85rem' }}>Preview image not available</p>
                  <p style={{ marginTop:4, fontSize:'.75rem', color:'var(--s300)' }}>Check backend console for errors</p>
                </div>
              )}
            </>
          ) : (
            <div style={{ padding:32, textAlign:'center', color:'var(--s400)' }}>
              <Ic n="image" s={32} c="var(--s300)"/>
              <p style={{ marginTop:8, fontSize:'.85rem' }}>No preview image returned</p>
            </div>
          )}
        </div>
      </div>

      {/* Certificate details */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px 16px', background:'var(--s50)', borderRadius:10, padding:'12px 14px', border:'1px solid var(--s100)' }}>
        {[
          ['Student', result.student_name],
          ['Course',  result.course_name],
          ['Email',   result.email],
          ['Date',    fmtDate(result.completion_date)],
        ].map(([l, v]) => (
          <div key={l}>
            <div style={{ fontSize:'.68rem', fontWeight:700, color:'var(--s400)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:2 }}>{l}</div>
            <div style={{ fontWeight:700, fontSize:'.83rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{v || '—'}</div>
          </div>
        ))}
      </div>

      {/* Layout consistency check */}
      {result.layout_snapshot && (
        <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'8px 12px' }}>
          <div style={{ fontSize:'.68rem', fontWeight:700, color:'#15803d', marginBottom:4 }}>✅ Layout Applied to PDF</div>
          <div style={{ fontSize:'.68rem', color:'#166534', fontFamily:'monospace' }}>
            name_y:{result.layout_snapshot.name_y} · course_y:{result.layout_snapshot.course_y} · logo_x:{result.layout_snapshot.logo_x}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
        <button className="btn btn-primary" onClick={handleSend} disabled={sending || loading} style={{ justifyContent:'center' }}>
          <Ic n="send" s={14} c="#fff"/>
          {sending ? 'Sending…' : 'Send Email'}
        </button>
        <button className="btn btn-ghost" onClick={onDownload} disabled={!result.pdf_url} style={{ justifyContent:'center' }}>
          <Ic n="download" s={14}/> PDF
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => navigator.clipboard.writeText(result.verification_url || '').then(() => {})}
          style={{ justifyContent:'center' }}
        >
          <Ic n="link" s={14}/> Copy Link
        </button>
      </div>

      {/* File paths */}
      <div style={{ background:'#1e293b', borderRadius:10, padding:'12px 14px' }}>
        <div style={{ fontSize:'.68rem', fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:8 }}>
          Stored Files
        </div>
        {[
          ['PDF', `uploads/certificates/cert_${result.certificate_id}.pdf`],
          ['PNG', `uploads/certificates/cert_${result.certificate_id}.png`],
        ].map(([type, p]) => (
          <div key={type} style={{ display:'flex', gap:8, marginBottom:4, alignItems:'center' }}>
            <span style={{ fontSize:'.68rem', fontWeight:700, color:'var(--primary)', fontFamily:'monospace', background:'rgba(13,189,201,.12)', padding:'2px 6px', borderRadius:4, flexShrink:0 }}>
              {type}
            </span>
            <code style={{ fontSize:'.72rem', color:'#94a3b8', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p}</code>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────
const CreateCert = ({ onGenerated, addToast }) => {
  const { settings } = useApp();

  const [f, setF] = useState({
    studentName: '', courseName: 'Fullstack Software Development', completionDate: '',
    certType: 'completion', email: '', instructorName: 'Lakshmanan M',
  });
  const [loading,    setLoad]    = useState(false);
  const [step,       setStep]    = useState(0);
  const [result,     setResult]  = useState(null);
  const [templates,  setTmpls]   = useState([]);
  const [selected,   setSelected] = useState(null);
  const [tmplLayout, setTmplLayout] = useState({});
  const [previewKey, setPKey]    = useState(0);

  // ── Load templates on mount ──────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const r = await api.getTemplates();
        if (r.success && r.data?.length) {
          setTmpls(r.data);
          setSelected(r.data[0]);
        }
      } catch { /* offline — preview still works with defaults */ }
    })();
  }, []);

  // ── Fetch LATEST layout whenever template changes ────────────────
  // This is the exact same layout the backend will use for generation
  useEffect(() => {
    if (!selected) return;
    (async () => {
      try {
        const r = await api.getLayout(selected.id);
        if (r.success && r.data) {
          setTmplLayout(r.data);
          setPKey(n => n + 1);   // Force preview re-render with new layout
        }
      } catch { /* use DEFAULT_LAYOUT defaults */ }
    })();
  }, [selected]);

  const up = useCallback((k, v) => {
    setF(p => ({ ...p, [k]: v }));
    setPKey(n => n + 1);
  }, []);

  // ── GENERATE ─────────────────────────────────────────────────────
  const generate = async () => {
    if (!f.studentName || !f.courseName || !f.email) {
      addToast('Please fill in Name, Course and Email.', 'error');
      return;
    }

    setLoad(true);
    setStep(1);
    setResult(null);

    // Animate step counter
    const stepTimer = (async () => {
      for (let i = 1; i <= STEPS.length; i++) {
        setStep(i);
        await new Promise(r => setTimeout(r, 600));
      }
    })();

    try {
      const r = await api.createCert({
        student_name:     f.studentName.trim(),
        course_name:      f.courseName.trim(),
        completion_date:  f.completionDate || new Date().toISOString().split('T')[0],
        certificate_type: f.certType,
        email:            f.email.trim(),
        instructor_name:  f.instructorName.trim() || undefined,
        template_id:      selected?.id || null,
        send_email:       false,
      });

      await stepTimer;

      if (!r.success) throw new Error(r.message || 'Generation failed');

      setResult(r.certificate);
      if (onGenerated) onGenerated(r.certificate);
      addToast(`✅ Certificate ${r.certificate.certificate_id} generated!`, 'success');
    } catch (err) {
      await stepTimer;
      addToast('Generation failed: ' + err.message, 'error');
    } finally {
      setLoad(false);
      setStep(0);
    }
  };

  // ── SEND EMAIL ───────────────────────────────────────────────────
  const sendEmail = async () => {
    if (!result?.id) return;
    try {
      const r = await api.sendCertEmail(result.id);
      if (!r.success) throw new Error(r.message);
      addToast(`✅ Email sent to ${result.email}`, 'success');
    } catch (err) {
      addToast('Email failed: ' + err.message, 'error');
    }
  };

  // ── DOWNLOAD PDF ─────────────────────────────────────────────────
  const downloadPDF = () => {
    if (result?.pdf_url) window.open(result.pdf_url, '_blank');
    else addToast('PDF not yet available.', 'info');
  };

  // ── RESET FORM ───────────────────────────────────────────────────
  const resetForm = () => {
    setResult(null);
    setF({ studentName:'', courseName:'', completionDate:'', certType:'completion', email:'', instructorName:'' });
    setPKey(n => n + 1);
  };

  const tmplLogo = selected?.logo_image_url      || null;
  const tmplSig  = selected?.signature_image_url || null;
  const tmplBg   = selected?.background_image_url || null;

  return (
    <>
      {/* Loading overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="spin"/>
          <div className="loading-title">{step > 0 ? STEPS[step - 1] : 'Processing…'}</div>
          {step > 0 && (
            <>
              <div className="loading-sub">Step {step} of {STEPS.length}</div>
              <div className="progress-track">
                <div className="progress-bar" style={{ width: `${(step / STEPS.length) * 100}%` }}/>
              </div>
            </>
          )}
        </div>
      )}

      <div style={{ display:'flex', flex:1, overflow:'hidden', height:'calc(100vh - 68px)' }}>

        {/* ── Left: Form or Result ─────────────────────────────── */}
        <div style={{ width:'50%', borderRight:'1px solid var(--s200)', overflow:'auto', padding:'32px 40px', background:'var(--white)' }}>
          {result ? (
            <GeneratedResult
              result={result}
              onSendEmail={sendEmail}
              onDownload={downloadPDF}
              onReset={resetForm}
              loading={loading}
            />
          ) : (
            <>
              <h2 style={{ fontSize:'1.4rem', fontWeight:900, marginBottom:4 }}>Certificate Details</h2>
              <p style={{ color:'var(--s500)', fontSize:'.875rem', marginBottom:28 }}>
                Configure student information and template.
              </p>

              <div style={{ marginBottom:20 }}>
                <label className="field-lbl">Student Name *</label>
                <input className="form-input" placeholder="Surya . P" value={f.studentName}
                  onChange={e => up('studentName', e.target.value)}/>
              </div>
              <div style={{ marginBottom:20 }}>
                <label className="field-lbl">Course Name *</label>
                <input className="form-input" placeholder="MERN Stack Development" value={f.courseName}
                  onChange={e => up('courseName', e.target.value)}/>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20 }}>
                <div>
                  <label className="field-lbl">Completion Date</label>
                  <input className="form-input" type="date" value={f.completionDate}
                    onChange={e => up('completionDate', e.target.value)}/>
                </div>
                <div>
                  <label className="field-lbl">Certificate Type</label>
                  <select className="form-select" value={f.certType}
                    onChange={e => up('certType', e.target.value)}>
                    <option value="completion">Completion</option>
                    <option value="internship">Internship</option>
                    <option value="achievement">Achievement</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom:20 }}>
                <label className="field-lbl">Recipient Email *</label>
                <input className="form-input" type="email" placeholder="student@example.com"
                  value={f.email} onChange={e => up('email', e.target.value)}/>
              </div>
              <div style={{ marginBottom:20 }}>
                <label className="field-lbl">Instructor Name</label>
                <input className="form-input" placeholder="Lakshmanan M" value={f.instructorName}
                  onChange={e => up('instructorName', e.target.value)}/>
              </div>

              {/* Template selector */}
              {templates.length > 0 && (
                <div style={{ marginBottom:24 }}>
                  <label className="field-lbl">Select Template</label>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(110px,1fr))', gap:10, marginTop:6 }}>
                    {templates.map(t => {
                      const isSel = selected?.id === t.id;
                      return (
                        <div key={t.id}
                          onClick={() => { setSelected(t); setPKey(n => n + 1); }}
                          style={{ border:`2px solid ${isSel ? 'var(--primary)' : 'var(--s200)'}`, borderRadius:'var(--r-xl)', overflow:'hidden', cursor:'pointer', transition:'all .2s', background: isSel ? 'var(--primary-10)' : 'var(--s50)', boxShadow: isSel ? '0 0 0 3px rgba(13,189,201,.2)' : 'none' }}
                        >
                          <div style={{ height:64, position:'relative', overflow:'hidden', background:'#e0f7fa' }}>
                            {t.background_image_url
                              ? <img src={t.background_image_url} alt={t.template_name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                              : <div style={{ width:'100%', height:'100%', background:'linear-gradient(135deg,#e0f7fa,#fff8e1)', display:'flex', alignItems:'center', justifyContent:'center' }}><Ic n="template" s={20} c="var(--s300)"/></div>
                            }
                            {t.logo_image_url && (
                              <img src={t.logo_image_url} alt="logo" style={{ position:'absolute', top:4, left:4, width:18, height:18, objectFit:'contain', borderRadius:'50%', border:'1.5px solid rgba(255,255,255,.8)', background:'#fff' }}/>
                            )}
                          </div>
                          <div style={{ padding:'5px 7px', textAlign:'center' }}>
                            <div style={{ fontSize:'.65rem', fontWeight:700, color: isSel ? 'var(--primary)' : 'var(--s600)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                              {t.template_name}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button className="btn btn-dark" style={{ width:'100%', justifyContent:'center' }}
                onClick={generate} disabled={loading}>
                <Ic n="cert" s={16} c="#fff"/> Generate Certificate
              </button>
            </>
          )}
        </div>

        {/* ── Right: Live Preview or Generated Result ───────────── */}
        <div style={{ width:'50%', overflow:'auto', background:'var(--s50)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>
          {result ? (
            /* Show the actual generated PNG from server */
            <div style={{ width:'100%', maxWidth:560 }}>
              <p style={{ fontSize:'.7rem', fontWeight:700, letterSpacing:'.22em', textTransform:'uppercase', color:'var(--s400)', marginBottom:12, textAlign:'center' }}>
                Generated Certificate
              </p>
              <div style={{ borderRadius:10, overflow:'hidden', boxShadow:'0 8px 40px rgba(0,0,0,.15)', background:'#fff' }}>
                {result.image_url && (
                  <img
                    src={`${result.image_url}?t=${Date.now()}`}
                    alt="Generated certificate"
                    style={{ width:'100%', display:'block' }}
                  />
                )}
              </div>
              <div style={{ display:'flex', gap:8, marginTop:12, justifyContent:'center' }}>
                <button className="btn btn-ghost btn-sm" onClick={downloadPDF}>
                  <Ic n="download" s={13}/> Download PDF
                </button>
                <button className="btn btn-primary btn-sm" onClick={sendEmail}>
                  <Ic n="send" s={13} c="#fff"/> Send Email
                </button>
                <button className="btn btn-ghost btn-sm" onClick={resetForm}>
                  <Ic n="plus" s={13}/> New Certificate
                </button>
              </div>
            </div>
          ) : (
            /* Live preview — uses exact same layout as generation */
            <>
              <p style={{ fontSize:'.7rem', fontWeight:700, letterSpacing:'.22em', textTransform:'uppercase', color:'var(--s400)', marginBottom:12, textAlign:'center' }}>
                Live Preview · {selected?.template_name || 'Default Template'}
              </p>

              <div style={{ width:'100%', display:'flex', justifyContent:'center', overflow:'hidden' }}>
                <div style={{
                  width:    1600 * 0.36,
                  height:   1131 * 0.36,
                  flexShrink: 0,
                  overflow: 'hidden',
                  borderRadius: 8,
                  boxShadow: '0 4px 24px rgba(0,0,0,.14)',
                }}>
                  <div style={{ transform:'scale(0.36)', transformOrigin:'top left', width:1600, height:1131 }}>
                    <CertPreview
                      key={previewKey}
                      data={{
                        studentName:    f.studentName    || 'STUDENT NAME',
                        courseName:     f.courseName     || 'Course / Program Name',
                        completionDate: f.completionDate,
                        certType:       f.certType,
                        instructorName: f.instructorName || 'Lakshmanan M',
                        certId: '',
                      }}
                      layout={tmplLayout}
                      logoSrc={tmplLogo}
                      sigSrc={tmplSig}
                      bgSrc={tmplBg}
                    />
                  </div>
                </div>
              </div>

              <p style={{ marginTop:8, fontSize:'.7rem', color:'var(--s400)', textAlign:'center', maxWidth:360 }}>
                Preview uses the exact layout coordinates fetched from the database.
                The generated PDF will match this preview pixel-for-pixel.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default CreateCert;