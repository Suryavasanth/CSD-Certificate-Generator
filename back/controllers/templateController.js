// backend/controllers/templateController.js
const db     = require('../config/db');
const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

// ── Multer storage — uploads/templates/ inside backend ────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // ✅ FIX: path relative to this file (controllers/) → ../uploads/templates
    const dir = path.join(__dirname, '../uploads/templates');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  },
});

exports.upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpeg|jpg|png|gif|webp|pdf|svg)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('Only image/PDF files are allowed (JPEG, PNG, GIF, WEBP, PDF, SVG).'));
    }
  },
}).fields([
  { name: 'background_image', maxCount: 1 },
  { name: 'logo_image',       maxCount: 1 },
  { name: 'signature_image',  maxCount: 1 },
]);

// ── GET ALL ───────────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const type   = req.query.type || '';
    let where    = 'WHERE is_active = 1';
    const params = [];
    if (type) { where += ' AND template_type = ?'; params.push(type); }

    const [rows] = await db.query(
      `SELECT * FROM templates ${where} ORDER BY usage_count DESC, created_at DESC`,
      params
    );

    // Build full URLs for images
    const base = process.env.CERT_BASE_URL || 'http://localhost:5000';
    const withUrls = rows.map(t => ({
      ...t,
      background_image_url: t.background_image ? `${base}/uploads/templates/${t.background_image}` : null,
      logo_image_url:       t.logo_image        ? `${base}/uploads/templates/${t.logo_image}`       : null,
      signature_image_url:  t.signature_image   ? `${base}/uploads/templates/${t.signature_image}`  : null,
    }));

    res.json({ success: true, data: withUrls });
  } catch (err) {
    console.error('getAll templates error:', err);
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

// ── GET ONE ───────────────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM templates WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Template not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── CREATE ────────────────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const { template_name, template_type = 'completion' } = req.body;
    if (!template_name) {
      return res.status(400).json({ success: false, message: 'template_name is required.' });
    }

    const bgImg  = req.files?.background_image?.[0]?.filename || null;
    const logoImg= req.files?.logo_image?.[0]?.filename       || null;
    const sigImg = req.files?.signature_image?.[0]?.filename  || null;

    const [result] = await db.query(
      `INSERT INTO templates (template_name, template_type, background_image, logo_image, signature_image, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [template_name, template_type, bgImg, logoImg, sigImg, req.user?.id || null]
    );

    res.status(201).json({
      success: true,
      message: 'Template created successfully.',
      id: result.insertId,
      files: { background_image: bgImg, logo_image: logoImg, signature_image: sigImg },
    });
  } catch (err) {
    console.error('Template create error:', err);
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

// ── UPDATE ────────────────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    const { template_name, template_type } = req.body;
    const bgImg  = req.files?.background_image?.[0]?.filename;
    const logoImg= req.files?.logo_image?.[0]?.filename;
    const sigImg = req.files?.signature_image?.[0]?.filename;

    let sql    = 'UPDATE templates SET updated_at = NOW()';
    const params = [];
    if (template_name) { sql += ', template_name = ?';    params.push(template_name); }
    if (template_type) { sql += ', template_type = ?';    params.push(template_type); }
    if (bgImg)         { sql += ', background_image = ?'; params.push(bgImg); }
    if (logoImg)       { sql += ', logo_image = ?';       params.push(logoImg); }
    if (sigImg)        { sql += ', signature_image = ?';  params.push(sigImg); }
    sql += ' WHERE id = ?';
    params.push(req.params.id);

    await db.query(sql, params);
    res.json({ success: true, message: 'Template updated.' });
  } catch (err) {
    console.error('Template update error:', err);
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

// ── DUPLICATE ─────────────────────────────────────────────────
exports.duplicate = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM templates WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Template not found.' });

    const t = rows[0];
    const [result] = await db.query(
      `INSERT INTO templates (template_name, template_type, background_image, logo_image, signature_image, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [`${t.template_name} (Copy)`, t.template_type, t.background_image, t.logo_image, t.signature_image, req.user?.id || null]
    );

    res.status(201).json({ success: true, message: 'Template duplicated.', id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

// ── DELETE (soft) ──────────────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    await db.query('UPDATE templates SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Template deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
