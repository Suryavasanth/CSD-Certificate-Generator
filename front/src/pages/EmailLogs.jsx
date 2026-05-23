// src/pages/EmailLogs.jsx
import { useState, useEffect, useCallback } from 'react';
import Ic from '../components/Ic';
import { api } from '../services/api';
import { avColor, initials, fmtDateTime } from '../utils/helpers';

const EmailLogs = ({ addToast }) => {
  const [logs,    setLogs]    = useState([]);
  const [stats,   setStats]   = useState({ total:0, sent:0, opened:0, failed:0 });
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState('');
  const [search,  setSearch]  = useState('');
  const [page,    setPage]    = useState(1);
  const [totalPg, setTotalPg] = useState(1);
  const [total,   setTotal]   = useState(0);
  const PER_PAGE = 10;

  const tabs = [
    { id:'',       label:'All Logs' },
    { id:'sent',   label:'Sent' },
    { id:'opened', label:'Opened' },
    { id:'failed', label:'Failed' },
    { id:'bounced',label:'Bounced' },
  ];

  const loadLogs = useCallback(async (pg = 1, q = search, st = tab) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: PER_PAGE };
      if (q)  params.search = q;
      if (st) params.status = st;
      const r = await api.getEmailLogs(params);
      if (r.success) {
        setLogs(r.data || []);
        setTotalPg(r.pagination?.pages || 1);
        setTotal(r.pagination?.total || 0);
      }
    } catch { /* offline */ }
    setLoading(false);
  }, [search, tab]);

  useEffect(() => {
    api.emailStats().then(r => { if (r.success) setStats(r.stats); }).catch(() => {});
  }, []);

  useEffect(() => { loadLogs(1, search, tab); }, [search, tab]);

  const changePage = p => { setPage(p); loadLogs(p); };

  const statDefs = [
    { label:'Total Emails',  key:'total',  bg:'#e0f7fa', ic:'#0dbdc9', icon:'mail' },
    { label:'Delivered',     key:'sent',   bg:'#dcfce7', ic:'#16a34a', icon:'check' },
    { label:'Opened',        key:'opened', bg:'#ede9fe', ic:'#7c3aed', icon:'eye' },
    { label:'Failed',        key:'failed', bg:'#fee2e2', ic:'#dc2626', icon:'x' },
  ];

  return (
    <div>
      <div className="page-hd">
        <div><h1 className="page-title">Email Logs</h1><p className="page-sub">Track and monitor certificate delivery status in real-time.</p></div>
        <button className="btn btn-ghost btn-sm" onClick={() => loadLogs(page)}><Ic n="refresh" s={14}/> Refresh</button>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns:'repeat(4,1fr)',marginBottom:20 }}>
        {statDefs.map((s, i) => (
          <div key={i} className="stat-card" style={{ padding:20,animationDelay:`${i*.08}s` }}>
            <div style={{ display:'flex',alignItems:'center',gap:14 }}>
              <div className="stat-icon-wrap" style={{ background:s.bg,marginBottom:0 }}><Ic n={s.icon} s={20} c={s.ic}/></div>
              <div>
                <div style={{ fontFamily:'Inter,sans-serif',fontSize:'1.8rem',fontWeight:900,lineHeight:1 }}>{stats[s.key] ?? 0}</div>
                <div style={{ fontSize:'.8rem',color:'var(--s500)',marginTop:4 }}>{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:'flex',gap:12,marginBottom:16,alignItems:'center',flexWrap:'wrap' }}>
        <div className="search-wrap" style={{ maxWidth:400 }}>
          <span className="search-icon"><Ic n="search" s={15}/></span>
          <input placeholder="Search by name or email…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/>
        </div>
      </div>

      <div className="pill-tabs" style={{ marginBottom:20 }}>
        {tabs.map(t => <button key={t.id} className={`pill-tab ${tab===t.id?'active':''}`} onClick={() => { setTab(t.id); setPage(1); }}>{t.label}</button>)}
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Recipient</th><th>Email</th><th>Cert ID</th><th>Type</th><th>Date Sent</th><th>Status</th><th>Error</th></tr></thead>
            <tbody>
              {loading
                ? Array(5).fill(0).map((_,i) => (
                    <tr key={i}>{Array(7).fill(0).map((_,j) => <td key={j}><div className="skeleton" style={{ height:14,width:'80%' }}/></td>)}</tr>
                  ))
                : logs.length === 0
                  ? <tr><td colSpan="7" style={{ textAlign:'center',padding:40,color:'var(--s400)' }}>No logs found.</td></tr>
                  : logs.map((l, i) => (
                    <tr key={l.id} style={{ animation:`fadeUp .4s ${i*.06}s ease both`,opacity:0,animationFillMode:'both' }}>
                      <td>
                        <div style={{ display:'flex',alignItems:'center',gap:9 }}>
                          <div className="init-av" style={{ background:avColor(l.recipient_name||l.email)+'22',color:avColor(l.recipient_name||l.email) }}>{initials(l.recipient_name||l.email||'?')}</div>
                          <span style={{ fontWeight:700,fontSize:'.875rem' }}>{l.recipient_name || '—'}</span>
                        </div>
                      </td>
                      <td style={{ color:'var(--s500)',fontSize:'.875rem' }}>{l.email}</td>
                      <td>
                        {l.certificate_id && (
                          <span style={{ fontFamily:'monospace',fontSize:'.78rem',background:'var(--primary-10)',color:'var(--primary-dark)',padding:'2px 8px',borderRadius:'var(--r-full)',fontWeight:700 }}>
                            {l.certificate_id}
                          </span>
                        )}
                      </td>
                      <td><span className="badge-tag">{l.certificate_type || l.subject?.split('—')[0]?.trim() || '—'}</span></td>
                      <td style={{ color:'var(--s500)',fontSize:'.85rem' }}>{fmtDateTime(l.sent_at)}</td>
                      <td><span className={`badge badge-${l.status}`}><span style={{ width:6,height:6,borderRadius:'50%',background:'currentColor',display:'inline-block' }}/>{l.status?.charAt(0).toUpperCase()+l.status?.slice(1)}</span></td>
                      <td style={{ color:'var(--red)',fontSize:'.8rem',maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{l.error_message || '—'}</td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
        <div style={{ padding:'14px 20px',borderTop:'1px solid var(--s100)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
          <span style={{ fontSize:'.8rem',color:'var(--s400)' }}>Showing {logs.length} of {total}</span>
          <div className="pagination">
            <button className="page-btn" disabled={page===1} onClick={() => changePage(page-1)}><Ic n="chevL" s={13}/></button>
            {[...Array(Math.max(1,totalPg))].map((_,i) => (
              <button key={i+1} className={`page-btn ${page===i+1?'active':''}`} onClick={() => changePage(i+1)}>{i+1}</button>
            ))}
            <button className="page-btn" disabled={page>=totalPg} onClick={() => changePage(page+1)}><Ic n="chevR" s={13}/></button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailLogs;
