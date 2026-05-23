// src/pages/Templates.jsx
import { useState, useEffect, useRef } from 'react';
import Ic from '../components/Ic';
import CertPreview from '../components/CertPreview';
import { api } from '../services/api';

const PREVIEW_DATA = { studentName:'Name Surname', courseName:'Professional Course', completionDate:'2026-01-15', certType:'completion', instructorName:'Instructor', certId:'' };

const Templates = ({ addToast }) => {
  const [tab,       setTab]     = useState('all');
  const [templates, setTmpls]  = useState([]);
  const [loading,   setLoading] = useState(true);
  const [saving,    setSaving]  = useState(false);
  const [showModal, setModal]   = useState(false);
  const [viewTmpl,  setView]    = useState(null);
  const [editTmpl,  setEdit]    = useState(null);

  const [newName,  setNewName]  = useState('');
  const [newType,  setNewType]  = useState('completion');
  const [bgFile,   setBgFile]   = useState(null);
  const [bgSrc,    setBgSrc]    = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoSrc,  setLogoSrc]  = useState(null);
  const [sigFile,  setSigFile]  = useState(null);
  const [sigSrc,   setSigSrc]   = useState(null);

  const bgRef   = useRef();
  const logoRef = useRef();
  const sigRef  = useRef();

  const tabs = [
    { id:'all',         label:'All' },
    { id:'completion',  label:'Course Completion' },
    { id:'internship',  label:'Internship' },
    { id:'achievement', label:'Academic Awards' },
  ];

  const loadTemplates = async (type = '') => {
    setLoading(true);
    try {
      const r = await api.getTemplates(type ? { type } : {});
      if (r.success) setTmpls(r.data || []);
    } catch { /* offline */ }
    setLoading(false);
  };

  useEffect(() => { loadTemplates(tab === 'all' ? '' : tab); }, [tab]);

  const readFile = (file, cb) => {
    const r = new FileReader();
    r.onload = e => cb(e.target.result);
    r.readAsDataURL(file);
  };

  const resetModal = () => {
    setNewName(''); setNewType('completion');
    setBgFile(null); setBgSrc(null);
    setLogoFile(null); setLogoSrc(null);
    setSigFile(null); setSigSrc(null);
    setEdit(null);
  };

  const openEdit = t => {
    setEdit(t);
    setNewName(t.template_name);
    setNewType(t.template_type);
    setBgSrc(t.background_image_url || null);
    setLogoSrc(t.logo_image_url || null);
    setSigSrc(t.signature_image_url || null);
    setModal(true);
  };

  const handleSave = async () => {
    if (!newName.trim()) { addToast('Template name is required.', 'error'); return; }
    setSaving(true);
    try {
      const form = new FormData();
      form.append('template_name', newName);
      form.append('template_type', newType);
      if (bgFile)   form.append('background_image', bgFile);
      if (logoFile) form.append('logo_image',        logoFile);
      if (sigFile)  form.append('signature_image',   sigFile);

      const r = editTmpl
        ? await api.updateTemplate(editTmpl.id, form)
        : await api.createTemplate(form);

      if (!r.success) throw new Error(r.message);
      addToast(editTmpl ? 'Template updated!' : 'Template saved!', 'success');
      await loadTemplates(tab === 'all' ? '' : tab);
    } catch (err) {
      addToast(err.message || 'Failed to save template.', 'error');
    } finally {
      setSaving(false);
      setModal(false);
      resetModal();
    }
  };

  const handleDuplicate = async t => {
    try {
      const r = await api.duplicateTemplate(t.id);
      if (!r.success) throw new Error(r.message);
      addToast('Template duplicated!', 'success');
      await loadTemplates(tab === 'all' ? '' : tab);
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleDelete = async id => {
    try {
      const r = await api.deleteTemplate(id);
      if (!r.success) throw new Error(r.message);
      addToast('Template deleted.', 'info');
      setTmpls(p => p.filter(t => t.id !== id));
    } catch (err) { addToast(err.message, 'error'); }
  };

  const tBg   = t => bgSrc   && editTmpl?.id === t?.id ? bgSrc   : t?.background_image_url || null;
  const tLogo = t => logoSrc && editTmpl?.id === t?.id ? logoSrc : t?.logo_image_url       || null;
  const tSig  = t => sigSrc  && editTmpl?.id === t?.id ? sigSrc  : t?.signature_image_url  || null;

  return (
    <div>
      {/* View Modal */}
      {viewTmpl && (
        <div className="modal-overlay" onClick={() => setView(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-hd">
              <span className="modal-title">{viewTmpl.template_name}</span>
              <button className="modal-close" onClick={() => setView(null)}><Ic n="x" s={14}/></button>
            </div>
            <div className="modal-body">
              <CertPreview data={PREVIEW_DATA} logoSrc={viewTmpl.logo_image_url} sigSrc={viewTmpl.signature_image_url} bgSrc={viewTmpl.background_image_url}/>
              <div style={{ marginTop:16,display:'flex',gap:12,flexWrap:'wrap' }}>
                {viewTmpl.background_image_url && (
                  <div style={{ display:'flex',alignItems:'center',gap:8,background:'var(--s50)',border:'1px solid var(--s200)',borderRadius:'var(--r-lg)',padding:'8px 12px' }}>
                    <img src={viewTmpl.background_image_url} alt="bg" style={{ width:40,height:28,objectFit:'cover',borderRadius:4 }}/>
                    <span style={{ fontSize:'.78rem',fontWeight:600,color:'var(--s600)' }}>Background</span>
                  </div>
                )}
                {viewTmpl.logo_image_url && (
                  <div style={{ display:'flex',alignItems:'center',gap:8,background:'var(--s50)',border:'1px solid var(--s200)',borderRadius:'var(--r-lg)',padding:'8px 12px' }}>
                    <img src={viewTmpl.logo_image_url} alt="logo" style={{ width:28,height:28,objectFit:'contain',borderRadius:'50%' }}/>
                    <span style={{ fontSize:'.78rem',fontWeight:600,color:'var(--s600)' }}>Logo</span>
                  </div>
                )}
                {viewTmpl.signature_image_url && (
                  <div style={{ display:'flex',alignItems:'center',gap:8,background:'var(--s50)',border:'1px solid var(--s200)',borderRadius:'var(--r-lg)',padding:'8px 12px' }}>
                    <img src={viewTmpl.signature_image_url} alt="sig" style={{ width:56,height:24,objectFit:'contain' }}/>
                    <span style={{ fontSize:'.78rem',fontWeight:600,color:'var(--s600)' }}>Signature</span>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-ft">
              <button className="btn btn-ghost" onClick={() => setView(null)}>Close</button>
              <button className="btn btn-ghost" onClick={() => { openEdit(viewTmpl); setView(null); }}><Ic n="settings" s={14}/> Edit</button>
              <button className="btn btn-primary" onClick={() => { handleDuplicate(viewTmpl); setView(null); }}><Ic n="duplicate" s={14} c="#fff"/> Duplicate</button>
            </div>
          </div>
        </div>
      )}

      {/* Upload / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => { setModal(false); resetModal(); }}>
          <div className="modal" style={{ maxWidth:600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-hd">
              <span className="modal-title">{editTmpl ? `Edit — ${editTmpl.template_name}` : 'Upload New Template'}</span>
              <button className="modal-close" onClick={() => { setModal(false); resetModal(); }}><Ic n="x" s={14}/></button>
            </div>
            <div className="modal-body" style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:20 }}>
              <div>
                <div style={{ marginBottom:16 }}>
                  <label className="field-lbl">Template Name *</label>
                  <input className="form-input" placeholder="e.g. Premium Corporate Blue" value={newName} onChange={e => setNewName(e.target.value)}/>
                </div>
                <div style={{ marginBottom:16 }}>
                  <label className="field-lbl">Certificate Type</label>
                  <select className="form-select" value={newType} onChange={e => setNewType(e.target.value)}>
                    <option value="completion">Course Completion</option>
                    <option value="internship">Internship</option>
                    <option value="achievement">Academic Award</option>
                  </select>
                </div>
                {[
                  { label:'Certificate Background', hint:'PNG, JPG — Your certificate design', field:'bg', ref_:bgRef, src:bgSrc, setSrc:setBgSrc, setFile:setBgFile, thumbStyle:{ width:56,height:40,objectFit:'cover',borderRadius:6 }, icon:'upload' },
                  { label:'Company Logo', hint:'PNG with transparency recommended', field:'logo', ref_:logoRef, src:logoSrc, setSrc:setLogoSrc, setFile:setLogoFile, thumbStyle:{ width:40,height:40,objectFit:'contain',borderRadius:'50%',border:'2px solid var(--s200)' }, icon:'cloud' },
                  { label:'Authorized Signature', hint:'Transparent PNG recommended', field:'sig', ref_:sigRef, src:sigSrc, setSrc:setSigSrc, setFile:setSigFile, thumbStyle:{ width:72,height:32,objectFit:'contain' }, icon:'settings' },
                ].map(({ label, hint, ref_, src, setSrc, setFile, thumbStyle, icon }) => (
                  <div key={label} style={{ marginBottom:12 }}>
                    <label className="field-lbl">{label}</label>
                    <div className="upload-slot" style={{ padding:'14px 16px',flexDirection:'row',gap:12,cursor:'pointer',minHeight:0 }} onClick={() => ref_.current.click()}>
                      {src
                        ? <img src={src} alt={label} style={{ ...thumbStyle, flexShrink:0 }}/>
                        : <div className="upload-slot-icon" style={{ width:40,height:40,flexShrink:0 }}><Ic n={icon} s={18} c="var(--s500)"/></div>
                      }
                      <div>
                        <div style={{ fontWeight:700,fontSize:'.82rem',color:'var(--s700)' }}>{src ? `Change ${label}` : `Upload ${label}`}</div>
                        <div style={{ fontSize:'.72rem',color:'var(--s400)',marginTop:2 }}>{hint}</div>
                      </div>
                      <input ref={ref_} type="file" accept="image/*" style={{ display:'none' }} onChange={e => { const f=e.target.files[0]; if(f) { setFile(f); readFile(f, setSrc); } }}/>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
                <label className="field-lbl">Live Preview</label>
                <div style={{ transform:'scale(.85)',transformOrigin:'top center',pointerEvents:'none' }}>
                  <CertPreview data={{ ...PREVIEW_DATA, certType: newType }} logoSrc={logoSrc} sigSrc={sigSrc} bgSrc={bgSrc}/>
                </div>
                {(logoSrc || sigSrc || bgSrc) && (
                  <div style={{ background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:'var(--r-lg)',padding:'8px 12px',fontSize:'.78rem',color:'#15803d',fontWeight:600 }}>
                    ✓ {[bgSrc&&'Background',logoSrc&&'Logo',sigSrc&&'Signature'].filter(Boolean).join(' · ')} uploaded
                  </div>
                )}
              </div>
            </div>
            <div className="modal-ft">
              <button className="btn btn-ghost" onClick={() => { setModal(false); resetModal(); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : <><Ic n="plus" s={14} c="#fff"/> {editTmpl ? 'Update Template' : 'Save Template'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-hd">
        <div><h1 className="page-title">Template Manager</h1><p className="page-sub">Upload backgrounds, logos & signatures — design your certificate library</p></div>
        <button className="btn btn-primary" onClick={() => { resetModal(); setModal(true); }}><Ic n="plus" s={16} c="#fff"/> Upload New Template</button>
      </div>

      <div className="u-tabs">
        {tabs.map(t => <div key={t.id} className={`u-tab ${tab===t.id?'active':''}`} onClick={() => setTab(t.id)}>{t.label}</div>)}
      </div>

      {loading ? (
        <div className="tmpl-grid">
          {Array(4).fill(0).map((_,i) => (
            <div key={i} className="card" style={{ overflow:'hidden' }}>
              <div className="skeleton" style={{ height:160 }}/>
              <div style={{ padding:16 }}>
                <div className="skeleton" style={{ height:16,marginBottom:8 }}/>
                <div className="skeleton" style={{ height:12,width:'60%' }}/>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="tmpl-grid">
          {templates.map((t, i) => (
            <div key={t.id} className="tmpl-card" style={{ animationDelay:`${i*.08}s` }}>
              <div className="tmpl-thumb" style={{ position:'relative',overflow:'hidden' }}>
                {t.background_image_url
                  ? (
                    <>
                      <img src={t.background_image_url} alt={t.template_name} style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover' }}/>
                      <div style={{ position:'relative',zIndex:2,width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'8px 10px',background:'rgba(0,0,0,.15)' }}>
                        {t.logo_image_url && <img src={t.logo_image_url} alt="logo" style={{ width:28,height:28,objectFit:'contain',borderRadius:'50%',border:'2px solid rgba(255,255,255,.7)',background:'#fff',marginBottom:5 }}/>}
                        <div style={{ fontSize:'.6rem',fontWeight:800,fontFamily:'Inter,sans-serif',color:'#fff',textShadow:'0 1px 4px rgba(0,0,0,.5)',textAlign:'center',lineHeight:1.3 }}>Certificate</div>
                        <div style={{ fontSize:'.5rem',color:'rgba(255,255,255,.8)',textAlign:'center',marginTop:2 }}>Name Surname</div>
                        {t.signature_image_url && <img src={t.signature_image_url} alt="sig" style={{ width:50,height:18,objectFit:'contain',marginTop:6,opacity:.85 }}/>}
                      </div>
                    </>
                  )
                  : (
                    <div style={{ width:'80%',transform:'scale(.52)',transformOrigin:'center',pointerEvents:'none',userSelect:'none' }}>
                      <CertPreview data={PREVIEW_DATA} logoSrc={t.logo_image_url} sigSrc={t.signature_image_url} mini/>
                    </div>
                  )
                }
                {(t.usage_count || 0) > 100 && <span style={{ position:'absolute',top:10,right:10,background:'#dcfce7',color:'#16a34a',fontSize:'.72rem',fontWeight:700,padding:'4px 10px',borderRadius:99,zIndex:3 }}>POPULAR</span>}
                <div style={{ position:'absolute',bottom:8,left:8,display:'flex',gap:4,zIndex:3 }}>
                  {t.logo_image_url       && <span style={{ background:'rgba(13,189,201,.85)',color:'#fff',fontSize:'.6rem',fontWeight:700,padding:'2px 6px',borderRadius:4 }}>LOGO</span>}
                  {t.signature_image_url  && <span style={{ background:'rgba(212,175,55,.85)',color:'#fff',fontSize:'.6rem',fontWeight:700,padding:'2px 6px',borderRadius:4 }}>SIG</span>}
                  {t.background_image_url && <span style={{ background:'rgba(99,102,241,.85)',color:'#fff',fontSize:'.6rem',fontWeight:700,padding:'2px 6px',borderRadius:4 }}>BG</span>}
                </div>
              </div>
              <div style={{ padding:'16px 18px 18px' }}>
                <div style={{ fontFamily:'Inter,sans-serif',fontSize:'.975rem',fontWeight:800,marginBottom:2 }}>{t.template_name}</div>
                <div style={{ fontSize:'.7rem',fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'var(--primary)',marginBottom:6 }}>{t.template_type}</div>
                <div style={{ fontSize:'.75rem',color:'var(--s400)',marginBottom:14,display:'flex',alignItems:'center',gap:5 }}>
                  <Ic n="calendar" s={12} c="var(--s400)"/> Used {t.usage_count || 0}×
                </div>
                <div style={{ display:'flex',gap:8 }}>
                  <button className="btn btn-ghost btn-sm" style={{ flex:1,justifyContent:'center' }} onClick={() => openEdit(t)}><Ic n="settings" s={13}/> Edit</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setView(t)} title="Preview"><Ic n="eye" s={13}/></button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDuplicate(t)} title="Duplicate"><Ic n="duplicate" s={13}/></button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)} title="Delete"><Ic n="trash" s={13}/></button>
                </div>
              </div>
            </div>
          ))}
          <div className="tmpl-card">
            <div className="upload-slot" style={{ height:'100%',minHeight:280 }} onClick={() => { resetModal(); setModal(true); }}>
              <div className="upload-slot-icon"><Ic n="upload" s={22} c="var(--s500)"/></div>
              <div style={{ fontWeight:700,fontSize:'.875rem',color:'var(--s700)',marginBottom:4 }}>Upload New Template</div>
              <div style={{ fontSize:'.78rem',color:'var(--s400)',textAlign:'center' }}>Background · Logo · Signature</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Templates;
