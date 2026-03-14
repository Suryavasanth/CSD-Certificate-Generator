// src/pages/CertsList.jsx
import { useState, useEffect, useCallback } from 'react';
import Ic from '../components/Ic';
import ConfirmModal from '../components/ConfirmModal';
import { api } from '../services/api';
import { avColor, initials, fmtDate } from '../utils/helpers';

// ─────────────────────────────────────────────────────────────────────
// Certificate View Modal — shows the stored PNG image (never regenerates)
// ─────────────────────────────────────────────────────────────────────
const CertViewModal = ({ cert, onClose, onDownload, onSend }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError,  setImgError]  = useState(false);
  const [sending,   setSending]   = useState(false);

  if (!cert) return null;

  const handleSend = async () => {
    setSending(true);
    await onSend(cert);
    setSending(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 760, width: '95vw' }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal-hd">
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:8, background:'var(--primary-10)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Ic n="eye" s={15} c="var(--primary)"/>
            </div>
            <div>
              <div className="modal-title" style={{ margin:0 }}>Certificate Preview</div>
              <div style={{ fontSize:'.72rem', color:'var(--s400)', fontFamily:'monospace', fontWeight:700 }}>{cert.certificate_id}</div>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}><Ic n="x" s={14}/></button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ padding: '20px 24px' }}>

          {/* ── Stored certificate image ── */}
          <div style={{ background:'#f8fafc', borderRadius:12, border:'1px solid var(--s200)', overflow:'hidden', marginBottom:16, position:'relative', minHeight:220 }}>
            {cert.image_url ? (
              <>
                {!imgLoaded && !imgError && (
                  <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8 }}>
                    <div className="spin" style={{ width:28, height:28, borderWidth:3 }}/>
                    <span style={{ fontSize:'.78rem', color:'var(--s400)' }}>Loading preview…</span>
                  </div>
                )}
                {imgError && (
                  <div style={{ padding:40, textAlign:'center', color:'var(--s400)' }}>
                    <Ic n="image" s={32} c="var(--s300)"/>
                    <p style={{ marginTop:8, fontSize:'.85rem' }}>Preview image unavailable</p>
                    <p style={{ fontSize:'.75rem', color:'var(--s300)' }}>Download the PDF to view the certificate</p>
                  </div>
                )}
                <img
                  src={cert.image_url}
                  alt={`Certificate ${cert.certificate_id}`}
                  onLoad={() => setImgLoaded(true)}
                  onError={() => { setImgError(true); setImgLoaded(true); }}
                  style={{ width:'100%', display: imgLoaded && !imgError ? 'block' : 'none', borderRadius:0 }}
                />
              </>
            ) : (
              <div style={{ padding:48, textAlign:'center' }}>
                <Ic n="image" s={40} c="var(--s300)"/>
                <p style={{ marginTop:12, color:'var(--s400)', fontSize:'.9rem', fontWeight:600 }}>No preview image stored</p>
                <p style={{ color:'var(--s300)', fontSize:'.8rem', marginTop:4 }}>Download the PDF to view this certificate</p>
              </div>
            )}
          </div>

          {/* ── Certificate details grid ── */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px 20px', background:'var(--s50)', borderRadius:10, padding:'14px 16px', border:'1px solid var(--s100)' }}>
            {[
              ['Student Name', cert.student_name],
              ['Email Address', cert.email],
              ['Course', cert.course_name],
              ['Completion Date', fmtDate(cert.completion_date)],
              ['Certificate Type', cert.certificate_type],
              ['Status', cert.status?.toUpperCase()],
            ].map(([label, value]) => (
              <div key={label}>
                <div style={{ fontSize:'.68rem', fontWeight:700, color:'var(--s400)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:2 }}>{label}</div>
                <div style={{ fontWeight:700, fontSize:'.85rem', color:'var(--s700)' }}>{value || '—'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer actions */}
        <div className="modal-ft">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-ghost" onClick={handleSend} disabled={sending}>
              <Ic n="send" s={14}/> {sending ? 'Sending…' : 'Send Email'}
            </button>
            {cert.pdf_url && (
              <button className="btn btn-primary" onClick={() => onDownload(cert)}>
                <Ic n="download" s={14} c="#fff"/> Download PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────
// Status badge color helper
// ─────────────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const cfg = {
    sent:      { bg:'#f0fdf4', color:'#16a34a', border:'#bbf7d0', label:'SENT' },
    generated: { bg:'#eff6ff', color:'#2563eb', border:'#bfdbfe', label:'GENERATED' },
    failed:    { bg:'#fef2f2', color:'#dc2626', border:'#fecaca', label:'FAILED' },
  };
  const s = cfg[status] || cfg.generated;
  return (
    <span style={{ fontSize:'.68rem', fontWeight:800, padding:'2px 8px', borderRadius:99, background:s.bg, color:s.color, border:`1px solid ${s.border}`, letterSpacing:'.04em' }}>
      {s.label}
    </span>
  );
};

// ─────────────────────────────────────────────────────────────────────
// Main CertsList Component
// ─────────────────────────────────────────────────────────────────────
const CertsList = ({ addToast }) => {
  const [certs,      setCerts]    = useState([]);
  const [loading,    setLoading]  = useState(true);
  const [search,     setSearch]   = useState('');
  const [statusF,    setStatusF]  = useState('');
  const [page,       setPage]     = useState(1);
  const [totalPages, setTotalPg]  = useState(1);
  const [total,      setTotal]    = useState(0);
  const [viewCert,   setViewCert] = useState(null);   // cert being previewed
  const [deleteId,   setDeleteId] = useState(null);
  const [sendingId,  setSendingId] = useState(null);  // row-level send spinner
  const PER_PAGE = 10;

  const load = useCallback(async (pg = 1, q = search, st = statusF) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: PER_PAGE };
      if (q)  params.search = q;
      if (st) params.status = st;
      const r = await api.getCerts(params);
      if (r.success) {
        setCerts(r.data || []);
        setTotalPg(r.pagination?.pages || 1);
        setTotal(r.pagination?.total  || 0);
      }
    } catch { /* offline */ }
    setLoading(false);
  }, [search, statusF]);

  useEffect(() => { load(1, search, statusF); }, [search, statusF]);

  // ── Download: open stored PDF url ──────────────────────────
  const handleDownload = cert => {
    if (cert.pdf_url) window.open(cert.pdf_url, '_blank');
    else addToast('PDF not available for this certificate.', 'info');
  };

  // ── Send email: uses stored PDF + PNG from DB ───────────────
  const handleSend = async cert => {
    setSendingId(cert.id);
    try {
      const r = await api.sendCertEmail(cert.id);
      if (!r.success) throw new Error(r.message);
      addToast(`✅ Email sent to ${cert.email}`, 'success');
      setCerts(p => p.map(c => c.id === cert.id ? { ...c, status:'sent' } : c));
      if (viewCert?.id === cert.id) setViewCert(prev => ({ ...prev, status:'sent' }));
    } catch (err) {
      addToast('Email failed: ' + err.message, 'error');
    }
    setSendingId(null);
  };

  // ── Delete ──────────────────────────────────────────────────
  const confirmDelete = async () => {
    try {
      const r = await api.deleteCert(deleteId);
      if (!r.success) throw new Error(r.message);
      addToast('Certificate deleted.', 'info');
      setCerts(p => p.filter(c => c.id !== deleteId));
      if (viewCert?.id === deleteId) setViewCert(null);
    } catch (err) { addToast(err.message, 'error'); }
    setDeleteId(null);
  };

  const exportCSV = () => { window.open(api.exportCSV(), '_blank'); addToast('CSV export started!', 'success'); };
  const changePage = p => { setPage(p); load(p); };

  return (
    <div>
      {/* Modals */}
      <CertViewModal
        cert={viewCert}
        onClose={() => setViewCert(null)}
        onDownload={handleDownload}
        onSend={handleSend}
      />
      <ConfirmModal
        open={!!deleteId}
        title="Delete Certificate"
        message="This will permanently delete the certificate record, PDF file, and preview image. This cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />

      {/* Page header */}
      <div className="page-hd">
        <div>
          <h1 className="page-title">Certificates</h1>
          <p className="page-sub">{total} certificate{total !== 1 ? 's' : ''} stored in database</p>
        </div>
        <button className="btn btn-ghost" onClick={exportCSV}><Ic n="export" s={15}/> Export CSV</button>
      </div>

      <div className="card">
        {/* Filters bar */}
        <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--s100)', display:'flex', gap:12, alignItems:'center', flexWrap:'wrap' }}>
          <div className="search-wrap" style={{ minWidth:240 }}>
            <span className="search-icon"><Ic n="search" s={15}/></span>
            <input
              placeholder="Search by name, course, email, ID…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="filter-select" value={statusF} onChange={e => { setStatusF(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="generated">Generated</option>
            <option value="failed">Failed</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={() => load(page)} title="Refresh">
            <Ic n="refresh" s={14}/>
          </button>
          <span style={{ marginLeft:'auto', fontSize:'.8rem', color:'var(--s400)' }}>
            {total} result{total !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Table */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Cert ID</th>
                <th>Student</th>
                <th>Course</th>
                <th>Type</th>
                <th>Date</th>
                <th>Status</th>
                <th style={{ textAlign:'center' }}>Preview</th>
                <th style={{ textAlign:'center', minWidth:180 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array(6).fill(0).map((_, i) => (
                    <tr key={i}>
                      {Array(8).fill(0).map((_, j) => (
                        <td key={j}><div className="skeleton" style={{ height:14, width: j === 1 ? '90%' : '70%' }}/></td>
                      ))}
                    </tr>
                  ))
                : certs.length === 0
                  ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign:'center', padding:56 }}>
                        <Ic n="cert" s={40} c="var(--s200)"/>
                        <p style={{ marginTop:12, color:'var(--s400)', fontWeight:600 }}>No certificates found</p>
                        <p style={{ color:'var(--s300)', fontSize:'.8rem', marginTop:4 }}>Generate a certificate to get started</p>
                      </td>
                    </tr>
                  )
                  : certs.map((c, i) => (
                    <tr key={c.id} style={{ animation:`fadeUp .35s ${i * .04}s ease both`, animationFillMode:'both', opacity:0 }}>

                      {/* Cert ID */}
                      <td>
                        <span style={{ fontFamily:'monospace', fontSize:'.75rem', background:'var(--primary-10)', color:'var(--primary-dark)', padding:'3px 8px', borderRadius:99, fontWeight:700 }}>
                          {c.certificate_id}
                        </span>
                      </td>

                      {/* Student */}
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                          <div className="init-av" style={{ background:avColor(c.student_name)+'22', color:avColor(c.student_name), flexShrink:0 }}>
                            {initials(c.student_name)}
                          </div>
                          <div>
                            <div style={{ fontWeight:700, fontSize:'.875rem' }}>{c.student_name}</div>
                            <div style={{ fontSize:'.72rem', color:'var(--s400)' }}>{c.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Course */}
                      <td style={{ maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontSize:'.85rem',fontFamily:"Montserrat" }}>
                        {c.course_name}
                      </td>

                      {/* Type */}
                      <td><span className="badge-tag">{c.certificate_type}</span></td>

                      {/* Date */}
                      <td style={{ color:'var(--s500)', fontSize:'.85rem', whiteSpace:'nowrap' }}>
                        {fmtDate(c.completion_date)}
                      </td>

                      {/* Status */}
                      <td><StatusBadge status={c.status}/></td>

                      {/* Preview thumbnail */}
                      <td style={{ textAlign:'center' }}>
                        {c.image_url ? (
                          <div
                            onClick={() => setViewCert(c)}
                            style={{ width:64, height:44, borderRadius:6, overflow:'hidden', border:'1.5px solid var(--s200)', cursor:'pointer', margin:'0 auto', transition:'transform .15s, box-shadow .15s', display:'inline-block' }}
                            onMouseEnter={e => { e.currentTarget.style.transform='scale(1.05)'; e.currentTarget.style.boxShadow='0 4px 12px rgba(0,0,0,.15)'; }}
                            onMouseLeave={e => { e.currentTarget.style.transform='scale(1)';    e.currentTarget.style.boxShadow='none'; }}
                            title="View certificate"
                          >
                            <img src={c.image_url} alt="preview" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}/>
                          </div>
                        ) : (
                          <div style={{ width:64, height:44, borderRadius:6, border:'1.5px dashed var(--s200)', margin:'0 auto', display:'flex', alignItems:'center', justifyContent:'center' }}>
                            <Ic n="image" s={14} c="var(--s300)"/>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ display:'flex', gap:5, justifyContent:'center' }}>

                          {/* View certificate (stored PNG) */}
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setViewCert(c)}
                            title="View Certificate"
                            style={{ display:'flex', alignItems:'center', gap:4, fontSize:'.75rem', padding:'4px 10px' }}
                          >
                            <Ic n="eye" s={13}/> View
                          </button>

                          {/* Download PDF */}
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDownload(c)}
                            title="Download PDF"
                            disabled={!c.pdf_url}
                            style={{ display:'flex', alignItems:'center', gap:4, fontSize:'.75rem', padding:'4px 10px' }}
                          >
                            <Ic n="download" s={13}/> PDF
                          </button>

                          {/* Send Email */}
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleSend(c)}
                            title="Send Email"
                            disabled={sendingId === c.id}
                            style={{ display:'flex', alignItems:'center', gap:4, fontSize:'.75rem', padding:'4px 10px' }}
                          >
                            {sendingId === c.id
                              ? <><div className="spin" style={{ width:11, height:11, borderWidth:2 }}/> Sending</>
                              : <><Ic n="send" s={13}/> Email</>
                            }
                          </button>

                          {/* Delete */}
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteId(c.id)}
                            title="Delete"
                            style={{ padding:'4px 8px' }}
                          >
                            <Ic n="trash" s={13}/>
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding:'14px 20px', borderTop:'1px solid var(--s100)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <span style={{ fontSize:'.8rem', color:'var(--s400)' }}>
            Showing {certs.length} of {total} result{total !== 1 ? 's' : ''}
          </span>
          <div className="pagination">
            <button className="page-btn" disabled={page === 1} onClick={() => changePage(page - 1)}>
              <Ic n="chevL" s={13}/>
            </button>
            {[...Array(Math.max(1, totalPages))].map((_, i) => (
              <button key={i+1} className={`page-btn ${page === i+1 ? 'active' : ''}`} onClick={() => changePage(i+1)}>
                {i+1}
              </button>
            ))}
            <button className="page-btn" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>
              <Ic n="chevR" s={13}/>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CertsList;
