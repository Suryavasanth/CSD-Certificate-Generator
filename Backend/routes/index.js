// backend/routes/index.js
const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');

const authCtrl  = require('../controllers/authController');
const certCtrl  = require('../controllers/certificateController');
const tmplCtrl  = require('../controllers/templateController');
const emailCtrl = require('../controllers/emailLogController');

// ─── AUTH ──────────────────────────────────────────────────────
router.post('/auth/login',           authCtrl.login);
router.get( '/auth/me',       auth,  authCtrl.getMe);
router.put( '/auth/profile',  auth,  authCtrl.updateProfile);
router.put( '/auth/password', auth,  authCtrl.changePassword);

// ─── CERTIFICATES ──────────────────────────────────────────────
// stats and export MUST come before /:id
router.get(   '/certificates/stats',        auth, certCtrl.stats);
router.get(   '/certificates/export/csv',   auth, certCtrl.exportCSV);
router.get(   '/certificates',              auth, certCtrl.getAll);
router.post(  '/certificates',              auth, certCtrl.create);
router.post(  '/certificates/generate',     auth, certCtrl.create);   // alias
router.get(   '/certificates/:id',          auth, certCtrl.getOne);
router.post(  '/certificates/:id/send',     auth, certCtrl.sendEmail);
router.delete('/certificates/:id',          auth, certCtrl.remove);

// Public verification (no auth)
router.get('/certificates/verify/:certId',  certCtrl.verify);

// ─── TEMPLATES ────────────────────────────────────────────────
router.get(   '/templates',                  auth, tmplCtrl.getAll);
router.get(   '/templates/:id',              auth, tmplCtrl.getOne);
router.post(  '/templates',                  auth, tmplCtrl.upload, tmplCtrl.create);
router.put(   '/templates/:id',              auth, tmplCtrl.upload, tmplCtrl.update);
router.post(  '/templates/:id/duplicate',    auth, tmplCtrl.duplicate);
router.delete('/templates/:id',              auth, tmplCtrl.remove);

// ─── TEMPLATE LAYOUTS ─────────────────────────────────────────
const layoutCtrl = require('../controllers/layoutController');
router.get(  '/templates/:templateId/layout',        auth, layoutCtrl.getLayout);
router.put(  '/templates/:templateId/layout',        auth, layoutCtrl.updateLayout);
router.post( '/templates/:templateId/layout/reset',  auth, layoutCtrl.resetLayout);
router.get(  '/layouts/defaults',                    auth, layoutCtrl.getDefaults);

// ─── EMAIL LOGS ────────────────────────────────────────────────
router.get('/email-logs',       auth, emailCtrl.getAll);
router.get('/email-logs/stats', auth, emailCtrl.stats);

// ─── SETTINGS ─────────────────────────────────────────────────
const settingsCtrl = require('../controllers/settingsController');
router.get('/settings',     auth, settingsCtrl.get);
router.put('/settings',     auth, settingsCtrl.upload, settingsCtrl.update);

module.exports = router;
