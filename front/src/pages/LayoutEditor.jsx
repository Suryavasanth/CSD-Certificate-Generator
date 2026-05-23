// src/pages/LayoutEditor.jsx
// Visual drag-and-drop certificate layout editor
// Admin drags field labels on the scaled canvas, coordinates saved to DB
import { useState, useEffect, useRef, useCallback } from 'react';
import Ic from '../components/Ic';
import CertPreview, { DEFAULT_LAYOUT } from '../components/CertPreview';
import { api } from '../services/api';

// ── Canvas display scale (canvas is 1600×1131, display at smaller size) ──
const DISPLAY_SCALE = 0.52;  // ~832 × 588px display

// ── Draggable field definitions ─────────────────────────────────────
const FIELDS = [
  { key:'name',       label:'Student Name',   xKey:'name_x',        yKey:'name_y',        color:'#1a7fd4', icon:'👤' },
  { key:'course',     label:'Course Name',    xKey:'course_x',      yKey:'course_y',      color:'#1a1a2e', icon:'📚' },
  { key:'type',       label:'Cert Title',     xKey:'type_x',        yKey:'type_y',        color:'#6366f1', icon:'🏆' },
  { key:'date',       label:'Issue Date',     xKey:'date_x',        yKey:'date_y',        color:'#16a34a', icon:'📅' },
  { key:'certId',     label:'Certificate ID', xKey:'cert_id_x',     yKey:'cert_id_y',     color:'#dc2626', icon:'🆔' },
  { key:'logo',       label:'Logo',           xKey:'logo_x',        yKey:'logo_y',        color:'#0891b2', icon:'🖼️' },
  { key:'signature',  label:'Signature',      xKey:'signature_x',   yKey:'signature_y',   color:'#d97706', icon:'✍️' },
  { key:'instructor', label:'Instructor Name',xKey:'instructor_x',  yKey:'instructor_y',  color:'#7c3aed', icon:'👨‍🏫' },
  { key:'role',       label:'Instructor Role',xKey:'role_x',        yKey:'role_y',        color:'#be185d', icon:'💼' },
];

// ── Style property panels for each field ────────────────────────────
const STYLE_PROPS = {
  name:       ['name_font_size','name_font_color','name_font_weight','name_text_transform','name_letter_spacing'],
  course:     ['course_font_size','course_font_color','course_font_weight'],
  type:       ['type_font_size','type_font_color','type_font_weight'],
  date:       ['date_font_size','date_font_color'],
  certId:     ['cert_id_font_size','cert_id_font_color'],
  instructor: ['instructor_font_size','instructor_font_color','instructor_font_weight'],
  role:       ['role_font_size','role_font_color'],
};

const LayoutEditor = ({ addToast }) => {
  const [templates, setTemplates]   = useState([]);
  const [selectedTmpl, setSelTmpl]  = useState(null);
  const [layout,       setLayout]   = useState({ ...DEFAULT_LAYOUT });
  const [activeField,  setActive]   = useState(null);
  const [loading,      setLoading]  = useState(false);
  const [saving,       setSaving]   = useState(false);
  const [showGrid,     setShowGrid] = useState(true);
  const [previewData]               = useState({
    studentName: 'SURYA P', courseName: 'MERN Stack Development',
    completionDate: '2026-04-01', certType: 'completion',
    instructorName: 'Lakshmanan M', certId: 'CSD-2026-0001',
  });

  const canvasRef = useRef(null);
  const dragging  = useRef(null);  // { fieldKey, startX, startY, startLayoutX, startLayoutY }

  // ── Load templates ─────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const r = await api.getTemplates();
        if (r.success && r.data?.length) {
          setTemplates(r.data);
          setSelTmpl(r.data[0]);
        }
      } catch { /* offline */ }
    })();
  }, []);

  // ── Load layout when template changes ──────────────────────
  useEffect(() => {
    if (!selectedTmpl) return;
    (async () => {
      setLoading(true);
      try {
        const r = await api.getLayout(selectedTmpl.id);
        if (r.success && r.data) setLayout({ ...DEFAULT_LAYOUT, ...r.data });
      } catch { /* use defaults */ }
      setLoading(false);
    })();
  }, [selectedTmpl]);

  // ── Mouse drag handlers ─────────────────────────────────────
  const onMouseDown = useCallback((e, fieldKey) => {
    e.preventDefault();
    const field = FIELDS.find(f => f.key === fieldKey);
    dragging.current = {
      fieldKey,
      xKey: field.xKey,
      yKey: field.yKey,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startLayoutX: layout[field.xKey] || 0,
      startLayoutY: layout[field.yKey] || 0,
    };
    setActive(fieldKey);

    const onMove = (e2) => {
      if (!dragging.current) return;
      const dx = (e2.clientX - dragging.current.startMouseX) / DISPLAY_SCALE;
      const dy = (e2.clientY - dragging.current.startMouseY) / DISPLAY_SCALE;
      const newX = Math.round(dragging.current.startLayoutX + dx);
      const newY = Math.round(dragging.current.startLayoutY + dy);
      setLayout(prev => ({
        ...prev,
        [dragging.current.xKey]: Math.max(0, Math.min(newX, prev.canvas_width  - 10)),
        [dragging.current.yKey]: Math.max(0, Math.min(newY, prev.canvas_height - 10)),
      }));
    };

    const onUp = () => {
      dragging.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [layout]);

  // ── Save layout to DB ───────────────────────────────────────
  const save = async () => {
    if (!selectedTmpl) return;
    setSaving(true);
    try {
      const r = await api.updateLayout(selectedTmpl.id, layout);
      if (!r.success) throw new Error(r.message);
      addToast('Layout saved successfully!', 'success');
    } catch (err) {
      addToast('Save failed: ' + err.message, 'error');
    }
    setSaving(false);
  };

  // ── Reset to defaults ───────────────────────────────────────
  const resetDefaults = async () => {
    if (!selectedTmpl) return;
    if (!window.confirm('Reset layout to default positions?')) return;
    try {
      const r = await api.resetLayout(selectedTmpl.id);
      if (r.success) {
        setLayout({ ...DEFAULT_LAYOUT, ...r.data });
        addToast('Layout reset to defaults.', 'info');
      }
    } catch (err) { addToast('Reset failed: ' + err.message, 'error'); }
  };

  // ── Update numeric field inline ─────────────────────────────
  const updateProp = (key, val) => {
    setLayout(prev => ({ ...prev, [key]: isNaN(+val) ? val : +val }));
  };

  const activeFieldDef = FIELDS.find(f => f.key === activeField);

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'calc(100vh - 68px)', overflow:'hidden' }}>

      {/* ── Top toolbar ─────────────────────────────────────── */}
      <div style={{ background:'var(--white)', borderBottom:'1px solid var(--s200)', padding:'10px 20px', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:'var(--primary-10)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Ic n="template" s={16} c="var(--primary)"/>
          </div>
          <div>
            <div style={{ fontWeight:800, fontSize:'.9rem' }}>Layout Editor</div>
            <div style={{ fontSize:'.7rem', color:'var(--s400)' }}>Drag fields to reposition · Click to edit style</div>
          </div>
        </div>

        {/* Template selector */}
        <select
          className="filter-select"
          value={selectedTmpl?.id || ''}
          onChange={e => {
            const t = templates.find(t => t.id === +e.target.value);
            if (t) setSelTmpl(t);
          }}
          style={{ minWidth:200 }}
        >
          {templates.map(t => <option key={t.id} value={t.id}>{t.template_name}</option>)}
        </select>

        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <label style={{ fontSize:'.78rem', color:'var(--s500)', display:'flex', alignItems:'center', gap:5, cursor:'pointer' }}>
            <input type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)}/>
            Grid
          </label>
        </div>

        <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
          <button className="btn btn-ghost btn-sm" onClick={resetDefaults}>
            <Ic n="refresh" s={13}/> Reset Defaults
          </button>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : <><Ic n="save" s={13} c="#fff"/> Save Layout</>}
          </button>
        </div>
      </div>

      {/* ── Main layout area ────────────────────────────────── */}
      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* ── Canvas area ─────────────────────────────────── */}
        <div style={{ flex:1, overflow:'auto', background:'#1e293b', display:'flex', alignItems:'flex-start', justifyContent:'center', padding:24, position:'relative' }}>
          {loading ? (
            <div style={{ color:'#94a3b8', display:'flex', gap:10, alignItems:'center', marginTop:100 }}>
              <div className="spin" style={{ width:20,height:20,borderWidth:3,borderColor:'#475569',borderTopColor:'var(--primary)' }}/> Loading layout…
            </div>
          ) : (
            <div
              ref={canvasRef}
              style={{
                position:'relative',
                width:  layout.canvas_width  * DISPLAY_SCALE,
                height: layout.canvas_height * DISPLAY_SCALE,
                flexShrink: 0,
                cursor:'default',
                boxShadow:'0 20px 60px rgba(0,0,0,.5)',
              }}
            >
              {/* Certificate preview at scaled size */}
              <CertPreview
                data={previewData}
                layout={layout}
                logoSrc={selectedTmpl?.logo_image_url    || null}
                sigSrc={selectedTmpl?.signature_image_url || null}
                bgSrc={selectedTmpl?.background_image_url || null}
                scale={DISPLAY_SCALE}
                showGrid={showGrid}
                activeField={activeField}
              />

              {/* ── Draggable handles overlaid on canvas ── */}
              {FIELDS.map(f => {
                const x = (layout[f.xKey] || 0) * DISPLAY_SCALE;
                const y = (layout[f.yKey] || 0) * DISPLAY_SCALE;
                const isActive = activeField === f.key;
                return (
                  <div
                    key={f.key}
                    onMouseDown={e => onMouseDown(e, f.key)}
                    style={{
                      position:'absolute',
                      left: x, top: y,
                      transform:'translate(-50%, -50%)',
                      width:22, height:22,
                      borderRadius:'50%',
                      background: isActive ? f.color : `${f.color}cc`,
                      border: `2.5px solid ${isActive ? '#fff' : 'rgba(255,255,255,.6)'}`,
                      cursor:'grab',
                      zIndex:100,
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize:10,
                      boxShadow: isActive ? `0 0 0 3px ${f.color}55, 0 2px 8px rgba(0,0,0,.3)` : '0 1px 4px rgba(0,0,0,.3)',
                      transition:'box-shadow .15s',
                      userSelect:'none',
                    }}
                    title={`${f.label} (drag to move)\n${f.xKey.replace('_x','')} X:${layout[f.xKey]} Y:${layout[f.yKey]}`}
                  >
                    <span style={{ fontSize:8, lineHeight:1 }}>{f.icon}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Right panel: field list + style editor ────────── */}
        <div style={{ width:260, background:'var(--white)', borderLeft:'1px solid var(--s200)', overflow:'auto', flexShrink:0 }}>

          {/* Field list */}
          <div style={{ padding:'14px 16px 8px', borderBottom:'1px solid var(--s100)' }}>
            <div style={{ fontSize:'.7rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.1em', color:'var(--s400)', marginBottom:8 }}>Fields</div>
            {FIELDS.map(f => (
              <div
                key={f.key}
                onClick={() => setActive(f.key)}
                style={{
                  display:'flex', alignItems:'center', gap:8, padding:'7px 8px',
                  borderRadius:8, cursor:'pointer', marginBottom:2,
                  background: activeField === f.key ? `${f.color}15` : 'transparent',
                  border: `1.5px solid ${activeField === f.key ? f.color+'55' : 'transparent'}`,
                  transition:'all .15s',
                }}
              >
                <div style={{ width:8, height:8, borderRadius:'50%', background:f.color, flexShrink:0 }}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'.78rem', fontWeight:600 }}>{f.label}</div>
                  <div style={{ fontSize:'.65rem', color:'var(--s400)', fontFamily:'monospace' }}>
                    X:{layout[f.xKey] || 0} Y:{layout[f.yKey] || 0}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Style editor panel for selected field */}
          {activeField && activeFieldDef && (
            <div style={{ padding:'14px 16px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
                <div style={{ width:10, height:10, borderRadius:'50%', background:activeFieldDef.color }}/>
                <div style={{ fontWeight:700, fontSize:'.83rem' }}>{activeFieldDef.label}</div>
              </div>

              {/* X / Y coordinate inputs */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:12 }}>
                {[
                  [activeFieldDef.xKey, 'X pos'],
                  [activeFieldDef.yKey, 'Y pos'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <div style={{ fontSize:'.66rem', fontWeight:700, color:'var(--s400)', textTransform:'uppercase', marginBottom:3 }}>{label}</div>
                    <input
                      type="number"
                      className="form-input"
                      style={{ padding:'5px 8px', fontSize:'.8rem' }}
                      value={layout[key] || 0}
                      onChange={e => updateProp(key, e.target.value)}
                    />
                  </div>
                ))}
              </div>

              {/* Size inputs for logo/signature */}
              {(activeField === 'logo' || activeField === 'signature') && (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:12 }}>
                  {[
                    [activeField === 'logo' ? 'logo_width' : 'signature_width', 'W'],
                    [activeField === 'logo' ? 'logo_height' : 'signature_height', 'H'],
                  ].map(([key, label]) => (
                    <div key={key}>
                      <div style={{ fontSize:'.66rem', fontWeight:700, color:'var(--s400)', textTransform:'uppercase', marginBottom:3 }}>{label}</div>
                      <input type="number" className="form-input" style={{ padding:'5px 8px', fontSize:'.8rem' }}
                        value={layout[key] || 0} onChange={e => updateProp(key, e.target.value)}/>
                    </div>
                  ))}
                </div>
              )}

              {/* Style props for text fields */}
              {STYLE_PROPS[activeField] && (
                <div style={{ borderTop:'1px solid var(--s100)', paddingTop:10 }}>
                  <div style={{ fontSize:'.66rem', fontWeight:700, color:'var(--s400)', textTransform:'uppercase', marginBottom:8 }}>Typography</div>
                  {STYLE_PROPS[activeField].map(key => {
                    const label = key.replace(/^[a-z]+_/, '').replace(/_/g,' ');
                    const isColor = key.includes('color');
                    const isSize  = key.includes('size');
                    return (
                      <div key={key} style={{ marginBottom:8 }}>
                        <div style={{ fontSize:'.66rem', fontWeight:600, color:'var(--s400)', marginBottom:3, textTransform:'capitalize' }}>{label}</div>
                        {isColor ? (
                          <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                            <input type="color" value={layout[key] || '#000000'}
                              onChange={e => updateProp(key, e.target.value)}
                              style={{ width:32, height:28, border:'1px solid var(--s200)', borderRadius:6, cursor:'pointer', padding:2 }}/>
                            <input type="text" className="form-input" style={{ flex:1, padding:'4px 8px', fontSize:'.78rem', fontFamily:'monospace' }}
                              value={layout[key] || ''} onChange={e => updateProp(key, e.target.value)}/>
                          </div>
                        ) : isSize ? (
                          <input type="number" className="form-input" style={{ width:'100%', padding:'5px 8px', fontSize:'.8rem' }}
                            value={layout[key] || ''} onChange={e => updateProp(key, e.target.value)}/>
                        ) : (
                          <input type="text" className="form-input" style={{ width:'100%', padding:'5px 8px', fontSize:'.8rem' }}
                            value={layout[key] || ''} onChange={e => updateProp(key, e.target.value)}/>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ marginTop:12, padding:'10px', background:'var(--s50)', borderRadius:8, border:'1px solid var(--s100)' }}>
                <div style={{ fontSize:'.66rem', color:'var(--s400)', lineHeight:1.6 }}>
                  💡 <strong>Drag the circle</strong> on the canvas to move this field, or type coordinates above for precision.
                </div>
              </div>
            </div>
          )}

          {!activeField && (
            <div style={{ padding:'24px 16px', textAlign:'center', color:'var(--s400)' }}>
              <Ic n="template" s={32} c="var(--s200)"/>
              <p style={{ marginTop:10, fontSize:'.82rem', lineHeight:1.6 }}>Click a field in the list or drag a handle on the canvas to edit its position and style.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LayoutEditor;
