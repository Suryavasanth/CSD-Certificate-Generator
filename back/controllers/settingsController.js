// backend/controllers/settingsController.js
const db     = require('../config/db');
const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

// ── Multer for settings uploads ───────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/settings');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${Date.now()}${ext}`);
  },
});

exports.upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/\.(jpeg|jpg|png|gif|webp|svg)$/i.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('Only image files allowed.'));
    }
  },
}).fields([
  { name: 'company_logo',       maxCount: 1 },
  { name: 'default_signature',  maxCount: 1 },
]);

// ── Ensure settings table + default row ──────────────────────
async function ensureSettings() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS settings (
      id                INT AUTO_INCREMENT PRIMARY KEY,
      company_name      VARCHAR(150) DEFAULT 'Cloud Space Designs',
      company_email     VARCHAR(150) DEFAULT 'admin@cloudspacedesigns.com',
      company_logo      VARCHAR(255) NULL,
      default_signature VARCHAR(255) NULL,
      address           VARCHAR(255) NULL,
      website           VARCHAR(255) NULL,
      phone             VARCHAR(50)  NULL,
      updated_at        DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  const [rows] = await db.query('SELECT id FROM settings LIMIT 1');
  if (!rows.length) {
    await db.query(`
      INSERT INTO settings (company_name, company_email)
      VALUES ('Cloud Space Designs', 'admin@cloudspacedesigns.com')
    `);
  }
}

// ── GET ───────────────────────────────────────────────────────
exports.get = async (req, res) => {
  try {
    await ensureSettings();
    const [rows] = await db.query('SELECT * FROM settings LIMIT 1');
    const base   = process.env.CERT_BASE_URL || 'http://localhost:5000';
    const s      = rows[0];
    res.json({
      success: true,
      data: {
        ...s,
        company_logo_url:       s.company_logo       ? `${base}/uploads/settings/${s.company_logo}`       : null,
        default_signature_url:  s.default_signature  ? `${base}/uploads/settings/${s.default_signature}`  : null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── PUT ───────────────────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    await ensureSettings();
    const { company_name, company_email, address, website, phone } = req.body;

    const updates = [];
    const params  = [];

    if (company_name)  { updates.push('company_name = ?');  params.push(company_name); }
    if (company_email) { updates.push('company_email = ?'); params.push(company_email); }
    if (address)       { updates.push('address = ?');       params.push(address); }
    if (website)       { updates.push('website = ?');       params.push(website); }
    if (phone)         { updates.push('phone = ?');         params.push(phone); }

    if (req.files?.company_logo?.[0]) {
      updates.push('company_logo = ?');
      params.push(req.files.company_logo[0].filename);
    }
    if (req.files?.default_signature?.[0]) {
      updates.push('default_signature = ?');
      params.push(req.files.default_signature[0].filename);
    }

    if (updates.length) {
      await db.query(`UPDATE settings SET ${updates.join(', ')} WHERE id = 1`, params);
    }

    // Return updated
    const [rows] = await db.query('SELECT * FROM settings LIMIT 1');
    const base   = process.env.CERT_BASE_URL || 'http://localhost:5000';
    const s      = rows[0];
    res.json({
      success: true,
      message: 'Settings updated.',
      data: {
        ...s,
        company_logo_url:      s.company_logo      ? `${base}/uploads/settings/${s.company_logo}`      : null,
        default_signature_url: s.default_signature ? `${base}/uploads/settings/${s.default_signature}` : null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
