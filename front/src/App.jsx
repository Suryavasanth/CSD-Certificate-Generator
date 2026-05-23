// src/App.jsx
import { useState, useCallback } from 'react';
import { useApp } from './contexts/AppContext';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ConfirmModal from './components/ConfirmModal';
import { ToastArea } from './components/Toast';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Templates from './pages/Templates';
import CreateCert from './pages/CreateCert';
import CertsList from './pages/CertsList';
import EmailLogs from './pages/EmailLogs';
import Settings from './pages/Settings';
import LayoutEditor from './pages/LayoutEditor';
import './styles/global.css';

const TITLES = {
  dashboard: 'Dashboard Overview',
  create:    'Create Certificate',
  layout:    'Layout Editor',
  templates: 'Template Manager',
  certs:     'Certificates',
  logs:      'Email Logs',
  settings:  'Settings',
};

export default function App() {
  const { user, logout, toasts, addToast, darkMode, setDarkMode, settings } = useApp();
  const [page,          setPage]   = useState('dashboard');
  const [mini,          setMini]   = useState(false);
  const [logoutConfirm, setLC]     = useState(false);

  const handleLogout = ()  => setLC(true);
  const confirmLogout = () => { logout(); setLC(false); addToast('Logged out successfully.', 'info'); };

  const handleGenerated = useCallback(cert => {
    addToast(`Certificate ${cert.certificate_id} added!`, 'success');
  }, [addToast]);

  const fullH = page === 'create' || page === 'layout';

  if (!user) return (
    <>
      <LoginPage/>
      <ToastArea toasts={toasts}/>
    </>
  );

  return (
    <>
      <ConfirmModal
        open={logoutConfirm}
        title="Logout Confirmation"
        message="Are you sure you want to logout? You will need to sign in again."
        onConfirm={confirmLogout}
        onCancel={() => setLC(false)}
        danger={false}
      />
      <div className="app">
        <Sidebar
          page={page}
          setPage={setPage}
          mini={mini}
          user={user}
          onLogout={handleLogout}
          companyName={settings?.company_name}
        />
        <div className="main">
          <Topbar
            title={TITLES[page]}
            onToggle={() => setMini(m => !m)}
            user={user}
            setPage={setPage}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />
          {fullH
            ? <CreateCert onGenerated={handleGenerated} addToast={addToast}/>
            : (
              <div className="content">
                {page === 'dashboard' && <Dashboard setPage={setPage} addToast={addToast}/>}
                {page === 'templates' && <Templates addToast={addToast}/>}
                {page === 'certs'     && <CertsList addToast={addToast}/>}
                {page === 'logs'      && <EmailLogs addToast={addToast}/>}
                {page === 'settings'  && <Settings  addToast={addToast}/>}
              </div>
            )
          }
        </div>
      </div>
      {page === 'layout' && (
        <div style={{ position:'fixed', inset:0, zIndex:200, background:'var(--white)', display:'flex', flexDirection:'column' }}>
          <div style={{ display:'flex', alignItems:'center', padding:'0 16px', borderBottom:'1px solid var(--s200)', height:68, flexShrink:0, background:'var(--white)' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage('templates')} style={{ marginRight:12 }}>
              ← Back
            </button>
            <span style={{ fontWeight:800, fontSize:'.95rem' }}>Certificate Layout Editor</span>
          </div>
          <div style={{ flex:1, overflow:'hidden' }}>
            <LayoutEditor addToast={addToast}/>
          </div>
        </div>
      )}
          {/* }
        </div>
      </div>
      <ToastArea toasts={toasts}/> */}
    </>
  );
}
