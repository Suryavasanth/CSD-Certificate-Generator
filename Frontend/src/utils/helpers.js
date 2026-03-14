// src/utils/helpers.js
export const initials = s => s ? s.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';
export const fmtDate  = d => {
  if (!d) return '—';
  try { return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'short',  year: 'numeric' }); }
  catch { return d; }
};
export const fmtDateTime = d => {
  if (!d) return '—';
  try { return new Date(d).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return d; }
};
const COLORS = ['#0dbdc9', '#8b5cf6', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#ec4899'];
export const avColor = n => COLORS[(n || '').charCodeAt(0) % COLORS.length];
