// backend/controllers/layoutController.js
// Manages template_layouts table: get, update, reset to defaults
const db = require('../config/db');
const { DEFAULT_LAYOUT } = require('../services/pdfService');

// ── Get layout for a template (auto-create with defaults if missing) ──
exports.getLayout = async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);

    // Ensure template exists
    const [tmpl] = await db.query('SELECT id FROM templates WHERE id = ?', [templateId]);
    if (!tmpl.length) return res.status(404).json({ success: false, message: 'Template not found.' });

    // Get or create layout row
    let [rows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
    if (!rows.length) {
      await db.query('INSERT IGNORE INTO template_layouts (template_id) VALUES (?)', [templateId]);
      [rows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Update layout coordinates for a template ─────────────────────────
exports.updateLayout = async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);

    // Ensure layout row exists
    await db.query('INSERT IGNORE INTO template_layouts (template_id) VALUES (?)', [templateId]);

    // Allowed fields to update (whitelist for security)
    const ALLOWED = [
      'canvas_width','canvas_height',
      'name_x','name_y','name_font_size','name_font_color','name_font_weight','name_font_family','name_text_align','name_text_transform','name_letter_spacing',
      'course_x','course_y','course_font_size','course_font_color','course_font_weight','course_font_family','course_text_align',
      'type_x','type_y','type_font_size','type_font_color','type_font_weight','type_font_family','type_text_align',
      'date_x','date_y','date_font_size','date_font_color',
      'cert_id_x','cert_id_y','cert_id_font_size','cert_id_font_color',
      'logo_x','logo_y','logo_width','logo_height',
      'signature_x','signature_y','signature_width','signature_height',
      'instructor_x','instructor_y','instructor_font_size','instructor_font_color','instructor_font_weight',
      'role_x','role_y','role_font_size','role_font_color',
    ];

    const updates = {};
    for (const key of ALLOWED) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    await db.query(
      `UPDATE template_layouts SET ${setClauses}, updated_at = NOW() WHERE template_id = ?`,
      [...Object.values(updates), templateId]
    );

    const [rows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
    res.json({ success: true, message: 'Layout updated.', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Reset layout to system defaults ─────────────────────────────────
exports.resetLayout = async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);
    await db.query('DELETE FROM template_layouts WHERE template_id = ?', [templateId]);
    await db.query('INSERT IGNORE INTO template_layouts (template_id) VALUES (?)', [templateId]);
    const [rows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
    res.json({ success: true, message: 'Layout reset to defaults.', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Get defaults (for the editor to show reference values) ──────────
exports.getDefaults = async (req, res) => {
  res.json({ success: true, data: DEFAULT_LAYOUT });
};
