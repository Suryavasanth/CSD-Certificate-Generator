// src/services/api.js
const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getToken = () => localStorage.getItem('csd_token');

const headers = (isForm = false) => {
  const h = { Authorization: `Bearer ${getToken()}` };
  if (!isForm) h['Content-Type'] = 'application/json';
  return h;
};

async function request(method, path, body = null, isForm = false) {
  const opts = { method, headers: headers(isForm) };
  if (body) opts.body = isForm ? body : JSON.stringify(body);
  const res  = await fetch(`${BASE}/api${path}`, opts);
  const data = await res.json();
  if (!data.success && res.status === 401) {
    localStorage.removeItem('csd_token');
    localStorage.removeItem('csd_user');
    window.location.reload();
  }
  return data;
}

export const api = {
  // Auth
  login: (body)              => request('POST', '/auth/login', body),
  getMe: ()                  => request('GET',  '/auth/me'),
  updateProfile: (body)      => request('PUT',  '/auth/profile', body),
  changePassword: (body)     => request('PUT',  '/auth/password', body),

  // Dashboard
  stats: ()                  => request('GET',  '/certificates/stats'),

  // Certificates
  getCerts: (params = {})    => request('GET',  `/certificates?${new URLSearchParams(params)}`),
  getCert:  (id)             => request('GET',  `/certificates/${id}`),
  createCert: (body)         => request('POST', '/certificates', body),
  sendCertEmail: (id)        => request('POST', `/certificates/${id}/send`),
  deleteCert: (id)           => request('DELETE', `/certificates/${id}`),
  exportCSV: ()              => `${BASE}/api/certificates/export/csv`,

  // Templates
  getTemplates: (params = {}) => request('GET', `/templates?${new URLSearchParams(params)}`),
  createTemplate: (form)      => request('POST', '/templates', form, true),
  updateTemplate: (id, form)  => request('PUT',  `/templates/${id}`, form, true),
  duplicateTemplate: (id)     => request('POST', `/templates/${id}/duplicate`),
  deleteTemplate: (id)        => request('DELETE', `/templates/${id}`),

  // Template Layouts
  getLayout:      (templateId)         => request('GET',  `/templates/${templateId}/layout`),
  updateLayout:   (templateId, body)   => request('PUT',  `/templates/${templateId}/layout`, body),
  resetLayout:    (templateId)         => request('POST', `/templates/${templateId}/layout/reset`),
  getLayoutDefaults: ()                => request('GET',  '/layouts/defaults'),

  // Email Logs
  getEmailLogs: (params = {}) => request('GET', `/email-logs?${new URLSearchParams(params)}`),
  emailStats: ()              => request('GET', '/email-logs/stats'),

  // Settings
  getSettings: ()            => request('GET',  '/settings'),
  updateSettings: (form)     => request('PUT',  '/settings', form, true),
};
