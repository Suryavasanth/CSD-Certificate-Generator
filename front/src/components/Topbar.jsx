// src/components/Topbar.jsx
import Ic from './Ic';
import { avColor, initials } from '../utils/helpers';

const Topbar = ({ title, onToggle, user, setPage, darkMode, setDarkMode }) => (
  <header className="topbar">
    <button className="topbar-btn" style={{ border:'none',background:'transparent' }} onClick={onToggle}>
      <Ic n="menu" s={18} c="var(--s500)"/>
    </button>
    <span style={{ fontFamily:'Inter,sans-serif',fontSize:'1rem',fontWeight:800,color:'var(--s900)' }}>{title}</span>
    <div style={{ flex:1 }}/>
    <button className="topbar-btn" onClick={() => setDarkMode(d => !d)} title="Toggle dark mode">
      <Ic n={darkMode ? 'sun' : 'moon'} s={17} c="var(--s500)"/>
    </button>
    <button className="topbar-btn" onClick={() => setPage('logs')} title="Email Logs">
      <Ic n="bell" s={17} c="var(--s500)"/>
      <span className="notif-dot"/>
    </button>
    <div style={{ width:1,height:28,background:'var(--s200)',margin:'0 4px' }}/>
    <div className="topbar-profile" onClick={() => setPage('settings')}>
      <div style={{ textAlign:'right' }}>
        <div style={{ fontSize:'.8rem',fontWeight:700,color:'var(--s900)' }}>{user?.name}</div>
        <div style={{ fontSize:'.7rem',color:'var(--s500)' }}>Admin Account</div>
      </div>
      <div className="t-avatar" style={{ background: avColor(user?.name || '') }}>{initials(user?.name || '')}</div>
    </div>
  </header>
);

export default Topbar;
