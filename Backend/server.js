// backend/server.js
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const app = express();

// ── Ensure uploads directories exist ──────────────────────────
// Uploads lives INSIDE the backend folder
const uploadsDir = path.join(__dirname, 'uploads');
['', 'certificates', 'templates'].forEach(sub => {
  const dir = path.join(uploadsDir, sub);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// ── Serve uploaded files (PDFs, images) ──────────────────────
app.use('/uploads', express.static(uploadsDir));

// ── API Routes ────────────────────────────────────────────────
app.use('/api', require('./routes/index'));

// ── Health check ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status:  'ok',
    time:    new Date().toISOString(),
    service: 'Cloud Space Designs Certificate API',
    version: '2.0.0',
  });
});

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  // Multer file size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File too large. Maximum size is 20MB.' });
  }
  res.status(500).json({ success: false, message: err.message || 'Internal server error.' });
});

// ── Start server ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   ☁  Cloud Space Designs — Certificate API       ║');
  console.log(`║   Running on  http://localhost:${PORT}               ║`);
  console.log(`║   Mode: ${(process.env.NODE_ENV || 'development').padEnd(38)}║`);
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
});
