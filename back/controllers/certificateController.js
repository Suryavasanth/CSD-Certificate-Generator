// backend/controllers/certificateController.js
// Production-ready certificate generation pipeline.
// Guarantees: preview = PDF = PNG = email attachment (all identical)

'use strict';

const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');
const { generateCertificateFiles, DEFAULT_LAYOUT } = require('../services/pdfService');
const { sendCertificateEmail } = require('../services/emailService');

const BASE_URL = () => process.env.CERT_BASE_URL || 'http://localhost:5000';

// ── Sanitize middle-dot corruption from DB charset mismatches ─────────
// The · (U+00B7) stored as latin1 in a utf8mb4 column comes back as
// garbled sequences like "┤À", "Â·" etc. Fix all known patterns.
function sanitizeDots(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    .replace(/\u00C2\u00B7/g, '\u00B7')
    .replace(/┤À/g,           '\u00B7')
    .replace(/Ã—/g,           '\u00B7')
    .replace(/â€¢/g,          '\u00B7')
    .replace(/\xC2\xB7/g,     '\u00B7')
    .replace(/ {2,}/g, ' ')
    .trim();
}

// ─────────────────────────────────────────────────────────────────────
// MERGE DB ROW WITH DEFAULT_LAYOUT
// Always merges so NULL columns (new fields in old rows) get defaults.
// Also normalises MySQL integer columns back to strings where needed.
// ─────────────────────────────────────────────────────────────────────
function mergeLayout(dbRow = {}) {
  const merged = {};
  for (const [key, defaultVal] of Object.entries(DEFAULT_LAYOUT)) {
    const dbVal = dbRow[key];
    if (dbVal === null || dbVal === undefined || dbVal === '') {
      merged[key] = defaultVal;
    } else {
      merged[key] = dbVal;
    }
  }
  // Sanitize dot characters that may be corrupted from DB charset mismatch
  if (merged.tech_line)      merged.tech_line      = sanitizeDots(merged.tech_line);
  if (merged.ai_tools_text)  merged.ai_tools_text  = sanitizeDots(merged.ai_tools_text);
  if (merged.subheading_text) merged.subheading_text = sanitizeDots(merged.subheading_text);
  return merged;
}

// ─────────────────────────────────────────────────────────────────────
// AUTO-INCREMENT CERT ID
// Format: CSD-YYYYBBBSSSS  e.g. CSD-20260010001
// ─────────────────────────────────────────────────────────────────────
async function getNextCertId() {
  const year   = new Date().getFullYear();
  const batch  = '001';                    // ← change when new batch starts
  const prefix = `CSD-${year}${batch}`;

  const [rows] = await db.query(
    `SELECT certificate_id FROM certificates
     WHERE certificate_id LIKE ?
     ORDER BY id DESC
     LIMIT 1`,
    [`${prefix}%`]
  );

  if (!rows.length) return `${prefix}0001`;

  const existing  = rows[0].certificate_id;          // e.g. "CSD-20260010003"
  const serialStr = existing.slice(prefix.length);   // e.g. "0003"
  const last      = parseInt(serialStr, 10);

  return isNaN(last)
    ? `${prefix}0001`
    : `${prefix}${String(last + 1).padStart(4, '0')}`;
}

// ─────────────────────────────────────────────────────────────────────
// FETCH TEMPLATE + LATEST LAYOUT FROM DB
// Always reads fresh from DB — never uses cached/stale data.
// ─────────────────────────────────────────────────────────────────────
async function getTemplateWithLayout(templateId) {
  // No template selected → use pure defaults, no background/logo/sig
  if (!templateId) {
    return { template: null, layout: { ...DEFAULT_LAYOUT }, templateFiles: {} };
  }

  // 1. Load template record
  const [tmplRows] = await db.query('SELECT * FROM templates WHERE id = ?', [templateId]);
  if (!tmplRows.length) {
    console.warn(`Template ${templateId} not found — using defaults`);
    return { template: null, layout: { ...DEFAULT_LAYOUT }, templateFiles: {} };
  }
  const template = tmplRows[0];

  // 2. Ensure layout row exists (insert default row if first time)
  await db.query(
    'INSERT IGNORE INTO template_layouts (template_id) VALUES (?)',
    [templateId]
  );

  // 3. Load layout row — FRESH from DB every time
  const [layoutRows] = await db.query(
    'SELECT * FROM template_layouts WHERE template_id = ?',
    [templateId]
  );

  // 4. Merge DB row on top of DEFAULT_LAYOUT
  //    NULL fields → fall back to DEFAULT_LAYOUT value
  const layout = mergeLayout(layoutRows[0] || {});

  // 5. Template image files
  const templateFiles = {
    background_image: template.background_image || null,
    logo_image:       template.logo_image       || null,
    signature_image:  template.signature_image  || null,
  };

  return { template, layout, templateFiles };
}

// ─────────────────────────────────────────────────────────────────────
// SAVE LAYOUT SNAPSHOT TO certificate_layouts
// Snapshot is permanent — old certs never change even if template updates.
// ─────────────────────────────────────────────────────────────────────
async function saveCertLayout(certDbId, layout) {
  const L = mergeLayout(layout);   // Ensure all fields have values
  try {
    await db.query(
      `INSERT IGNORE INTO certificate_layouts
        (certificate_id,
         canvas_width, canvas_height,
         name_x, name_y, name_font_size, name_font_color, name_font_weight,
         name_font_family, name_text_transform, name_letter_spacing,
         course_x, course_y, course_font_size, course_font_color,
         course_font_weight, course_font_family,
         type_x, type_y, type_font_size, type_font_color, type_font_weight,
         date_x, date_y, date_font_size, date_font_color,
         cert_id_x, cert_id_y, cert_id_font_size, cert_id_font_color,
         logo_x, logo_y, logo_width, logo_height,
         signature_x, signature_y, signature_width, signature_height,
         instructor_x, instructor_y, instructor_font_size,
         instructor_font_color, instructor_font_weight,
         role_x, role_y, role_font_size, role_font_color,
         presented_y, completing_y, desc_y,
         tech_line, tech_line_y,
         ai_tools_text, ai_badge_y, subheading_text)
       VALUES
        (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        certDbId,
        L.canvas_width,               L.canvas_height,
        L.name_x       || 800,        L.name_y,
        L.name_font_size,             L.name_font_color,
        L.name_font_weight,           L.name_font_family  || 'Poppins,sans-serif',
        L.name_text_transform,        L.name_letter_spacing,
        L.course_x     || 800,        L.course_y,
        L.course_font_size,           L.course_font_color,
        L.course_font_weight,         L.course_font_family || 'Poppins,sans-serif',
        L.type_x       || 800,        L.type_y,
        L.type_font_size,             L.type_font_color,
        L.type_font_weight,
        L.date_x,                     L.date_y,
        L.date_font_size,             L.date_font_color,
        L.cert_id_x,                  L.cert_id_y,
        L.cert_id_font_size,          L.cert_id_font_color,
        L.logo_x,                     L.logo_y,
        L.logo_width,                 L.logo_height,
        L.signature_x,                L.signature_y,
        L.signature_width,            L.signature_height,
        L.instructor_x,               L.instructor_y,
        L.instructor_font_size,       L.instructor_font_color,
        L.instructor_font_weight,
        L.role_x,                     L.role_y,
        L.role_font_size,             L.role_font_color,
        L.presented_y,                L.completing_y,
        L.desc_y,
        L.tech_line,                  L.tech_line_y,
        L.ai_tools_text,              L.ai_badge_y,
        L.subheading_text,
      ]
    );
    console.log(`✅ Layout snapshot saved for cert DB id ${certDbId}`);
  } catch (e) {
    // Non-fatal — cert still generated, layout just won't be snapshotted
    console.error('saveCertLayout error:', e.message);
  }
}

// ─────────────────────────────────────────────────────────────────────
// CREATE / GENERATE CERTIFICATE
// Pipeline: fetch layout → generate files → save DB record → send email
// ─────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const {
      student_name, course_name, completion_date,
      certificate_type = 'completion',
      email, instructor_name, instructor_role,
      template_id,
      send_email = false,
    } = req.body;

    // ── Validate required fields ──────────────────────────────────
    const missing = [];
    if (!student_name)    missing.push('student_name');
    if (!course_name)     missing.push('course_name');
    if (!completion_date) missing.push('completion_date');
    if (!email)           missing.push('email');
    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`,
      });
    }

    // ── Step 1: Generate unique certificate ID ────────────────────
    const certificate_id   = await getNextCertId();
    const verification_url = `${BASE_URL()}/api/certificates/verify/${certificate_id}`;
    console.log(`🔑 Generating certificate: ${certificate_id}`);

    // ── Step 2: Fetch LATEST template + layout from DB ────────────
    // This is the single source of truth — same data the preview uses
    const { template, layout, templateFiles } = await getTemplateWithLayout(
      template_id ? parseInt(template_id) : null
    );
    console.log(`📐 Layout loaded: type_y=${layout.type_y}, name_y=${layout.name_y}, course_y=${layout.course_y}`);
    console.log(`   tech_line: ${layout.tech_line ? '✅' : '❌'}, ai_tools: ${layout.ai_tools_text ? '✅' : '❌'}`);

    // ── Step 3: Build certData (exactly what preview uses) ────────
    const certData = {
      certificate_id,
      student_name:     student_name.trim(),
      course_name:      course_name.trim(),
      completion_date,
      certificate_type,
      instructor_name:  instructor_name?.trim() || 'Lakshmanan M',
      instructor_role:  instructor_role?.trim() || null,
    };

    // ── Step 4: Generate PDF + PNG (Puppeteer) ────────────────────
    let pdf_path = null, pdf_url = null;
    let image_path = null, image_url = null;
    let layoutUsed = layout;

    try {
      const genResult = await generateCertificateFiles(certData, layout, templateFiles);
      pdf_path   = genResult.pdfRelative;
      pdf_url    = `${BASE_URL()}/uploads/${genResult.pdfRelative}`;
      image_path = genResult.pngRelative;
      image_url  = `${BASE_URL()}/uploads/${genResult.pngRelative}`;
      layoutUsed = genResult.layoutUsed;
      console.log(`✅ Files generated: ${genResult.pdfRelative} | ${genResult.pngRelative}`);
    } catch (genErr) {
      console.error('❌ PDF/PNG generation failed:', genErr.message);
      // Continue — save DB record even if file generation failed
    }

    // ── Step 5: Save certificate record to DB ─────────────────────
    const [dbResult] = await db.query(
      `INSERT INTO certificates
        (certificate_id, student_name, course_name, completion_date,
         certificate_type, email, instructor_name, template_id,
         pdf_path, pdf_url, image_path, image_url,
         verification_url, status, generated_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        certificate_id,
        certData.student_name,
        certData.course_name,
        completion_date,
        certificate_type,
        email.trim(),
        certData.instructor_name,
        template_id || null,
        pdf_path,
        pdf_url,
        image_path,
        image_url,
        verification_url,
        'generated',
        req.user?.id || null,
      ]
    );
    const certDbId = dbResult.insertId;
    console.log(`✅ Certificate saved to DB: id=${certDbId}`);

    // ── Step 6: Save layout snapshot (permanent record) ──────────
    await saveCertLayout(certDbId, layoutUsed);

    // ── Step 7: Send email (optional) ────────────────────────────
    let emailStatus = 'pending';
    if (send_email && email) {
      try {
        const pdfFull   = pdf_path   ? path.join(__dirname, '../uploads', pdf_path)   : null;
        const imageFull = image_path ? path.join(__dirname, '../uploads', image_path) : null;

        await sendCertificateEmail({
          to: email.trim(),
          certificateData: { ...certData, verification_url, email },
          // Use the NEWLY generated files — never cached/old paths
          pdfPath:   pdfFull   && fs.existsSync(pdfFull)   ? pdfFull   : null,
          imagePath: imageFull && fs.existsSync(imageFull) ? imageFull : null,
        });
        await db.query(
          `INSERT INTO email_logs (certificate_id, recipient_name, email, subject, status)
           VALUES (?,?,?,?,?)`,
          [certDbId, certData.student_name, email, 'Your Certificate — Cloud Space Designs', 'sent']
        );
        await db.query("UPDATE certificates SET status='sent' WHERE id=?", [certDbId]);
        emailStatus = 'sent';
        console.log(`✅ Email sent to ${email}`);
      } catch (emailErr) {
        console.error('❌ Email error:', emailErr.message);
        await db.query(
          `INSERT INTO email_logs (certificate_id, recipient_name, email, subject, status, error_message)
           VALUES (?,?,?,?,?,?)`,
          [certDbId, certData.student_name, email, 'Your Certificate', 'failed', emailErr.message]
        );
      }
    }

    // ── Step 8: Return full response ─────────────────────────────
    res.status(201).json({
      success: true,
      message: 'Certificate generated successfully.',
      certificate: {
        id:               certDbId,
        certificate_id,
        student_name:     certData.student_name,
        course_name:      certData.course_name,
        completion_date,
        certificate_type,
        email:            email.trim(),
        pdf_url,
        image_url,
        verification_url,
        email_status:     emailStatus,
        // Return layout used so frontend can verify consistency
        layout_snapshot: {
          type_y:      layoutUsed.type_y,
          name_y:      layoutUsed.name_y,
          course_y:    layoutUsed.course_y,
          logo_x:      layoutUsed.logo_x,
          logo_y:      layoutUsed.logo_y,
          tech_line:   layoutUsed.tech_line   || null,
          ai_tools:    layoutUsed.ai_tools_text || null,
          subheading:  layoutUsed.subheading_text || null,
        },
      },
    });
  } catch (err) {
    console.error('❌ Create certificate error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// GET ALL CERTIFICATES (paginated + filtered)
// ─────────────────────────────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const page   = Math.max(1, parseInt(req.query.page  || 1));
    const limit  = Math.min(100, parseInt(req.query.limit || 10));
    const search = req.query.search || '';
    const type   = req.query.type   || '';
    const status = req.query.status || '';
    const offset = (page - 1) * limit;

    let where  = 'WHERE 1=1';
    const params = [];
    if (search) {
      where += ' AND (c.student_name LIKE ? OR c.course_name LIKE ? OR c.email LIKE ? OR c.certificate_id LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (type)   { where += ' AND c.certificate_type = ?'; params.push(type);   }
    if (status) { where += ' AND c.status = ?';           params.push(status); }

    const [rows]  = await db.query(
      `SELECT c.*, t.template_name
       FROM certificates c
       LEFT JOIN templates t ON c.template_id = t.id
       ${where}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM certificates c ${where}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// GET ONE CERTIFICATE (with layout snapshot)
// ─────────────────────────────────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, t.template_name, t.background_image, t.logo_image, t.signature_image
       FROM certificates c
       LEFT JOIN templates t ON c.template_id = t.id
       WHERE c.id = ? OR c.certificate_id = ?`,
      [req.params.id, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    const [layoutRows] = await db.query(
      'SELECT * FROM certificate_layouts WHERE certificate_id = ?',
      [rows[0].id]
    );

    res.json({ success: true, data: { ...rows[0], layout: layoutRows[0] || null } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// PUBLIC VERIFY
// ─────────────────────────────────────────────────────────────────────
exports.verify = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT certificate_id, student_name, course_name, completion_date,
              certificate_type, status
       FROM certificates
       WHERE certificate_id = ?`,
      [req.params.certId]
    );
    if (!rows.length) return res.json({ success: false, valid: false, message: 'Certificate not found.' });
    res.json({ success: true, valid: true, certificate: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// SEND EMAIL (uses stored paths — always the correct generated files)
// ─────────────────────────────────────────────────────────────────────
exports.sendEmail = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    const cert = rows[0];

    // Resolve absolute paths from stored relative paths
    const pdfFull   = cert.pdf_path   ? path.join(__dirname, '../uploads', cert.pdf_path)   : null;
    const imageFull = cert.image_path ? path.join(__dirname, '../uploads', cert.image_path) : null;

    // Verify files actually exist before attaching
    const pdfExists   = pdfFull   && fs.existsSync(pdfFull);
    const imageExists = imageFull && fs.existsSync(imageFull);

    if (!pdfExists) {
      console.warn(`⚠️  PDF not found at: ${pdfFull}`);
    }

    await sendCertificateEmail({
      to: cert.email,
      certificateData: {
        ...cert,
        verification_url: cert.verification_url || `${BASE_URL()}/api/certificates/verify/${cert.certificate_id}`,
      },
      pdfPath:   pdfExists   ? pdfFull   : null,
      imagePath: imageExists ? imageFull : null,
    });

    await db.query(
      `INSERT INTO email_logs (certificate_id, recipient_name, email, subject, status)
       VALUES (?,?,?,?,?)`,
      [cert.id, cert.student_name, cert.email, 'Your Certificate — Cloud Space Designs', 'sent']
    );
    await db.query("UPDATE certificates SET status='sent' WHERE id=?", [cert.id]);

    res.json({ success: true, message: `Email sent to ${cert.email}` });
  } catch (err) {
    console.error('Send email error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// EXPORT CSV
// ─────────────────────────────────────────────────────────────────────
exports.exportCSV = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT certificate_id, student_name, course_name, email,
              certificate_type, status, DATE(created_at) as created_at
       FROM certificates
       ORDER BY created_at DESC`
    );
    const headers = ['certificate_id','student_name','course_name','email','certificate_type','status','created_at'];
    const lines   = rows.map(r =>
      headers.map(h => `"${(r[h] || '').toString().replace(/"/g, '""')}"`).join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="certificates.csv"');
    res.send([headers.join(','), ...lines].join('\n'));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// DELETE CERTIFICATE (removes files + DB record)
// ─────────────────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    // Delete physical files
    ['pdf_path', 'image_path'].forEach(field => {
      if (rows[0][field]) {
        const full = path.join(__dirname, '../uploads', rows[0][field]);
        if (fs.existsSync(full)) {
          try { fs.unlinkSync(full); } catch (e) { console.warn('Could not delete file:', e.message); }
        }
      }
    });

    await db.query('DELETE FROM certificates WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Certificate deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────────────────────────────
exports.stats = async (req, res) => {
  try {
    const [[{ total_certs }]]      = await db.query('SELECT COUNT(*) as total_certs FROM certificates');
    const [[{ emails_sent }]]      = await db.query("SELECT COUNT(*) as emails_sent FROM email_logs WHERE status='sent'");
    const [[{ active_templates }]] = await db.query('SELECT COUNT(*) as active_templates FROM templates WHERE is_active=1');
    const [[{ this_month }]]       = await db.query(
      "SELECT COUNT(*) as this_month FROM certificates WHERE MONTH(created_at)=MONTH(NOW()) AND YEAR(created_at)=YEAR(NOW())"
    );
    const [[{ failed_emails }]]    = await db.query("SELECT COUNT(*) as failed_emails FROM email_logs WHERE status='failed'");
    const [recent] = await db.query(
      `SELECT c.*, t.template_name
       FROM certificates c
       LEFT JOIN templates t ON c.template_id = t.id
       ORDER BY c.created_at DESC
       LIMIT 5`
    );

    res.json({
      success: true,
      stats:  { total_certs, emails_sent, active_templates, this_month, failed_emails },
      recent,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};