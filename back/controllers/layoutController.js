// backend/controllers/layoutController.js
const db = require('../config/db');
const { DEFAULT_LAYOUT } = require('../services/pdfService');

// ── Sanitize middle-dot corruption from DB charset mismatches ─────────
// The · (U+00B7) stored in a latin1/utf8 column comes back as garbled
// sequences like "┤À", "Â·", "\u00C2\u00B7" etc.
// This fixes ALL known patterns back to clean · before sending to frontend or PDF.
function sanitizeDots(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    .replace(/\u00C2\u00B7/g, '\u00B7')   // Â· (double-encoded UTF-8)
    .replace(/┤À/g,           '\u00B7')   // MySQL latin1 misread
    .replace(/Ã—/g,           '\u00B7')
    .replace(/â€¢/g,          '\u00B7')
    .replace(/\xC2\xB7/g,     '\u00B7')   // raw bytes
    .replace(/ {2,}/g, ' ')
    .trim();
}

// ── Apply sanitizeDots to all dot-bearing string fields ───────────────
function sanitizeLayout(layout) {
  if (!layout) return layout;
  const out = { ...layout };
  if (out.tech_line)      out.tech_line      = sanitizeDots(out.tech_line);
  if (out.ai_tools_text)  out.ai_tools_text  = sanitizeDots(out.ai_tools_text);
  if (out.subheading_text) out.subheading_text = sanitizeDots(out.subheading_text);
  return out;
}

// ── Helper: merge DB row with DEFAULT_LAYOUT so null fields get defaults ──
function mergeWithDefaults(dbRow) {
  const merged = {};
  for (const [key, defaultVal] of Object.entries(DEFAULT_LAYOUT)) {
    merged[key] = (dbRow[key] !== null && dbRow[key] !== undefined)
      ? dbRow[key]
      : defaultVal;
  }
  return sanitizeLayout(merged);   // ← sanitize AFTER merge
}

// ── Get layout for a template (auto-create with defaults if missing) ──
exports.getLayout = async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);

    const [tmpl] = await db.query('SELECT id FROM templates WHERE id = ?', [templateId]);
    if (!tmpl.length) return res.status(404).json({ success: false, message: 'Template not found.' });

    let [rows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
    if (!rows.length) {
      await db.query('INSERT IGNORE INTO template_layouts (template_id) VALUES (?)', [templateId]);
      [rows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
    }

    // Always merge so new fields (tech_line, ai_tools_text etc.) never come back null
    res.json({ success: true, data: mergeWithDefaults(rows[0] || {}) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Update layout coordinates ────────────────────────────────────────
exports.updateLayout = async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);

    await db.query('INSERT IGNORE INTO template_layouts (template_id) VALUES (?)', [templateId]);

    // Whitelist of allowed fields (includes all new columns)
    const ALLOWED = [
      'canvas_width','canvas_height',
      'name_x','name_y','name_font_size','name_font_color','name_font_weight',
      'name_font_family','name_text_align','name_text_transform','name_letter_spacing',
      'course_x','course_y','course_font_size','course_font_color','course_font_weight',
      'course_font_family','course_text_align',
      'type_x','type_y','type_font_size','type_font_color','type_font_weight',
      'type_font_family','type_text_align',
      'date_x','date_y','date_font_size','date_font_color',
      'cert_id_x','cert_id_y','cert_id_font_size','cert_id_font_color',
      'logo_x','logo_y','logo_width','logo_height',
      'signature_x','signature_y','signature_width','signature_height',
      'instructor_x','instructor_y','instructor_font_size','instructor_font_color','instructor_font_weight',
      'role_x','role_y','role_font_size','role_font_color',
      // New fields for Certificate_Final.png design
      'presented_y','completing_y','desc_y',
      'tech_line','tech_line_y',
      'ai_tools_text','ai_badge_y',
      'subheading_text',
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
    res.json({ success: true, message: 'Layout updated.', data: mergeWithDefaults(rows[0] || {}) });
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
    res.json({ success: true, message: 'Layout reset to defaults.', data: mergeWithDefaults(rows[0] || {}) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Get defaults (for editor reference) ─────────────────────────────
exports.getDefaults = async (req, res) => {
  res.json({ success: true, data: DEFAULT_LAYOUT });
};