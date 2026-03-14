// src/contexts/AppContext.js
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user,     setUser]     = useState(() => { try { return JSON.parse(localStorage.getItem('csd_user')); } catch { return null; } });
  const [settings, setSettings] = useState({ company_name: 'Cloud Space Designs', company_email: 'admin@cloudspacedesigns.com' });
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('csd_dark') === 'true');
  const [toasts,   setToasts]   = useState([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('csd_dark', darkMode);
  }, [darkMode]);

  // Load settings from API when logged in
  useEffect(() => {
    if (user) {
      api.getSettings().then(r => { if (r.success) setSettings(r.data); }).catch(() => {});
    }
  }, [user]);

  const addToast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
  }, []);

  const login = useCallback((u, token) => {
    localStorage.setItem('csd_token', token);
    localStorage.setItem('csd_user', JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('csd_token');
    localStorage.removeItem('csd_user');
    setUser(null);
  }, []);

  const refreshSettings = useCallback(async () => {
    const r = await api.getSettings();
    if (r.success) setSettings(r.data);
    return r.data;
  }, []);

  return (
    <AppContext.Provider value={{ user, login, logout, settings, setSettings, refreshSettings, darkMode, setDarkMode, toasts, addToast }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
