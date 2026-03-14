// src/components/Sidebar.jsx
import Ic from './Ic';
import { avColor, initials } from '../utils/helpers';
import logo from '../assets/csd_logo.png'

const Sidebar = ({ page, setPage, mini, user, onLogout, companyName }) => {
  const nav = [
    { id:'dashboard', label:'Dashboard',          icon:'dashboard' },
    { id:'create',    label:'Create Certificate',  icon:'cert' },
    { id:'templates', label:'Templates',           icon:'template' },
    { id:'layout',    label:'Layout Editor',        icon:'grid' },
    { id:'certs',     label:'Certificates',        icon:'cert' },
    { id:'logs',      label:'Email Logs',          icon:'mail' },
    { id:'settings',  label:'Settings',            icon:'settings' },
  ];
  return (
    <aside className={`sidebar ${mini ? 'mini' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon"><img src={logo} alt="logo" style={{ width: 35, height: 35, objectFit: 'contain' }} /></div>
        <div className="sidebar-logo-text">
          <div className="sidebar-logo-title">{companyName || 'Cloud Space'}</div>
          <div className="sidebar-logo-sub">CERTIFICATE Generator</div>
        </div>
      </div>
      <nav className="sidebar-nav">
        {nav.map(item => (
          <div key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}>
            <span className="nav-icon"><Ic n={item.icon} s={18} c={page === item.id ? '#fff' : 'rgba(255,255,255,.65)'}/></span>
            <span className="nav-label">{item.label}</span>
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="plan-card">
          <div className="plan-label">Plan Usage</div>
          <div className="plan-bar"><div className="plan-fill"/></div>
          <div className="plan-text">Monthly Active</div>
        </div>
        <div className="user-row" onClick={() => setPage('settings')}>
          <div className="user-avatar" style={{ background: avColor(user?.name || '') }}>{initials(user?.name || '')}</div>
          <div>
            <div style={{ fontSize:'.8rem',fontWeight:700,color:'#fff',whiteSpace:'nowrap' }}>{user?.name}</div>
            <div style={{ fontSize:'.68rem',color:'rgba(255,255,255,.55)',whiteSpace:'nowrap' }}>{user?.role || 'Admin'}</div>
          </div>
        </div>
        <div className="nav-item nav-logout" onClick={onLogout}>
          <span className="nav-icon"><Ic n="logout" s={18} c="#f87171"/></span>
          <span className="nav-label">Logout</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
