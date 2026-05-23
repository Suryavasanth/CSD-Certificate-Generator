// backend/controllers/certificateController.js
const db  = require('../config/db');
const path = require('path');
const fs   = require('fs');
const { generateCertificateFiles, DEFAULT_LAYOUT } = require('../services/pdfService');
const { sendCertificateEmail } = require('../services/emailService');

const BASE_URL = () => process.env.CERT_BASE_URL || 'http://localhost:5000';

// ── Unique cert ID ────────────────────────────────────────────────────
async function getNextCertId() {
  const year  = new Date().getFullYear();   // e.g. 2026
  const batch = '001';                      // change when new batch starts

  // Format: CSD-YYYYBBBSSSS e.g. CSD-20260010001
  const prefix = `CSD-${year}${batch}`;

  // Use MAX to get the highest existing serial for this prefix
  const [rows] = await db.query(
    `SELECT certificate_id FROM certificates
     WHERE certificate_id LIKE ?
     ORDER BY certificate_id DESC
     LIMIT 1`,
    [`${prefix}%`]
  );

  if (!rows.length) return `${prefix}0001`;

  // Extract the serial number — everything after the prefix
  const existing = rows[0].certificate_id;
  const serialStr = existing.replace(prefix, '');         // e.g. "0001"
  const last = parseInt(serialStr, 10);                   // e.g. 1

  if (isNaN(last)) return `${prefix}0001`;

  return `${prefix}${String(last + 1).padStart(4, '0')}`; // e.g. "CSD-202600100002"
}

// ── Fetch template + its layout from DB ──────────────────────────────
async function getTemplateWithLayout(templateId) {
  if (!templateId) return { template: null, layout: DEFAULT_LAYOUT };

  const [tmplRows] = await db.query('SELECT * FROM templates WHERE id = ?', [templateId]);
  if (!tmplRows.length) return { template: null, layout: DEFAULT_LAYOUT };

  const template = tmplRows[0];

  // Get layout (auto-create defaults if none exists)
  await db.query('INSERT IGNORE INTO template_layouts (template_id) VALUES (?)', [templateId]);
  const [layoutRows] = await db.query('SELECT * FROM template_layouts WHERE template_id = ?', [templateId]);
  const layout = layoutRows.length ? layoutRows[0] : DEFAULT_LAYOUT;

  return { template, layout };
}

// ── Save a certificate_layouts snapshot ──────────────────────────────
async function saveCertLayout(certDbId, layout) {
  const L = { ...DEFAULT_LAYOUT, ...layout };
  try {
    await db.query(
      `INSERT IGNORE INTO certificate_layouts
        (certificate_id,
         canvas_width, canvas_height,
         name_x, name_y, name_font_size, name_font_color, name_font_weight, name_font_family, name_text_transform, name_letter_spacing,
         course_x, course_y, course_font_size, course_font_color, course_font_weight, course_font_family,
         type_x, type_y, type_font_size, type_font_color, type_font_weight,
         date_x, date_y, date_font_size, date_font_color,
         cert_id_x, cert_id_y, cert_id_font_size, cert_id_font_color,
         logo_x, logo_y, logo_width, logo_height,
         signature_x, signature_y, signature_width, signature_height,
         instructor_x, instructor_y, instructor_font_size, instructor_font_color, instructor_font_weight,
         role_x, role_y, role_font_size, role_font_color)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        certDbId,
        L.canvas_width, L.canvas_height,
        L.name_x, L.name_y, L.name_font_size, L.name_font_color, L.name_font_weight, L.name_font_family || 'Montserrat, sans-serif', L.name_text_transform || 'uppercase', L.name_letter_spacing || '0.06em',
        L.course_x, L.course_y, L.course_font_size, L.course_font_color, L.course_font_weight, L.course_font_family || 'Montserrat, sans-serif',
        L.type_x || L.canvas_width / 2, L.type_y, L.type_font_size, L.type_font_color, L.type_font_weight || 'bold',
        L.date_x, L.date_y, L.date_font_size, L.date_font_color,
        L.cert_id_x, L.cert_id_y, L.cert_id_font_size, L.cert_id_font_color,
        L.logo_x, L.logo_y, L.logo_width, L.logo_height,
        L.signature_x, L.signature_y, L.signature_width, L.signature_height,
        L.instructor_x, L.instructor_y, L.instructor_font_size, L.instructor_font_color, L.instructor_font_weight || 'bold',
        L.role_x, L.role_y, L.role_font_size, L.role_font_color,
      ]
    );
  } catch (e) {
    console.warn('Could not save certificate_layout snapshot:', e.message);
  }
}

// ── CREATE / GENERATE ─────────────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const {
      student_name, course_name, completion_date,
      certificate_type = 'completion', email, instructor_name, instructor_role,
      template_id, send_email = false,
    } = req.body;

    if (!student_name || !course_name || !completion_date || !email) {
      return res.status(400).json({ success: false, message: 'student_name, course_name, completion_date and email are required.' });
    }

    const certificate_id   = await getNextCertId();
    const verification_url = `${BASE_URL()}/api/certificates/verify/${certificate_id}`;

    // ── Load template + layout ──────────────────────────────
    const { template, layout } = await getTemplateWithLayout(template_id);

    const templateFiles = {
      background_image: template?.background_image || null,
      logo_image:       template?.logo_image       || null,
      signature_image:  template?.signature_image  || null,
    };

    // ── Generate PDF + PNG using layout coordinates ─────────
    let pdf_path = null, pdf_url = null, image_path = null, image_url = null;
    let layoutUsed = layout;

    try {
      const result = await generateCertificateFiles(
        { certificate_id, student_name, course_name, completion_date, certificate_type, instructor_name: instructor_name || 'Lakshmanan M', instructor_role: instructor_role || null },
        layout,
        templateFiles
      );
      pdf_path   = result.pdfRelative;
      pdf_url    = `${BASE_URL()}/uploads/${result.pdfRelative}`;
      image_path = result.pngRelative;
      image_url  = `${BASE_URL()}/uploads/${result.pngRelative}`;
      layoutUsed = result.layoutUsed;
    } catch (pdfErr) {
      console.error('PDF/PNG generation error:', pdfErr.message);
    }

    // ── Save certificate to DB ──────────────────────────────
    const [result2] = await db.query(
      `INSERT INTO certificates
        (certificate_id, student_name, course_name, completion_date, certificate_type,
         email, instructor_name, template_id, pdf_path, pdf_url, image_path, image_url,
         verification_url, status, generated_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'generated',?)`,
      [
        certificate_id, student_name, course_name, completion_date, certificate_type,
        email, instructor_name || 'Lakshmanan M', template_id || null,
        pdf_path, pdf_url, image_path, image_url,
        verification_url, req.user?.id || null,
      ]
    );
    const certDbId = result2.insertId;

    // ── Snapshot layout for permanent record ────────────────
    await saveCertLayout(certDbId, layoutUsed);

    // ── Update template usage count ─────────────────────────
    if (template_id) {
      await db.query('UPDATE templates SET usage_count = usage_count + 1 WHERE id = ?', [template_id]);
    }

    // ── Optionally send email ───────────────────────────────
    let emailStatus = 'not_sent';
    if (send_email) {
      try {
        const pdfFull   = pdf_path   ? path.join(__dirname, '../uploads', pdf_path)   : null;
        const imageFull = image_path ? path.join(__dirname, '../uploads', image_path) : null;
        await sendCertificateEmail({
          to: email,
          certificateData: { certificate_id, student_name, course_name, completion_date, certificate_type, instructor_name, verification_url },
          pdfPath:   pdfFull   && fs.existsSync(pdfFull)   ? pdfFull   : null,
          imagePath: imageFull && fs.existsSync(imageFull) ? imageFull : null,
        });
        await db.query(
          `INSERT INTO email_logs (certificate_id, recipient_name, email, subject, status) VALUES (?,?,?,?,?)`,
          [certDbId, student_name, email, 'Your Certificate — Cloud Space Designs', 'sent']
        );
        await db.query("UPDATE certificates SET status='sent' WHERE id=?", [certDbId]);
        emailStatus = 'sent';
      } catch (emailErr) {
        console.error('Email error:', emailErr.message);
        await db.query(
          `INSERT INTO email_logs (certificate_id, recipient_name, email, subject, status, error_message) VALUES (?,?,?,?,?,?)`,
          [certDbId, student_name, email, 'Your Certificate', 'failed', emailErr.message]
        );
      }
    }

    res.status(201).json({
      success: true,
      message: 'Certificate generated and stored.',
      certificate: {
        id: certDbId, certificate_id, student_name, course_name, completion_date,
        certificate_type, email, pdf_url, image_url, verification_url,
        email_status: emailStatus,
      },
    });
  } catch (err) {
    console.error('Create certificate error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ALL ───────────────────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const page   = parseInt(req.query.page   || 1);
    const limit  = parseInt(req.query.limit  || 10);
    const search = req.query.search || '';
    const type   = req.query.type   || '';
    const status = req.query.status || '';
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];
    if (search) { where += ' AND (c.student_name LIKE ? OR c.course_name LIKE ? OR c.email LIKE ? OR c.certificate_id LIKE ?)'; params.push(`%${search}%`,`%${search}%`,`%${search}%`,`%${search}%`); }
    if (type)   { where += ' AND c.certificate_type = ?'; params.push(type); }
    if (status) { where += ' AND c.status = ?';           params.push(status); }

    const [rows] = await db.query(
      `SELECT c.*, t.template_name FROM certificates c LEFT JOIN templates t ON c.template_id = t.id ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM certificates c ${where}`, params);

    res.json({ success: true, data: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ONE ───────────────────────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, t.template_name, t.background_image, t.logo_image, t.signature_image
       FROM certificates c LEFT JOIN templates t ON c.template_id = t.id
       WHERE c.id = ? OR c.certificate_id = ?`,
      [req.params.id, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    // Also return the layout snapshot used for this cert
    const [layoutRows] = await db.query('SELECT * FROM certificate_layouts WHERE certificate_id = ?', [rows[0].id]);

    res.json({ success: true, data: { ...rows[0], layout: layoutRows[0] || null } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── PUBLIC VERIFY ─────────────────────────────────────────────────────
exports.verify = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT certificate_id, student_name, course_name, completion_date, certificate_type, status FROM certificates WHERE certificate_id = ?',
      [req.params.certId]
    );
    if (!rows.length) return res.json({ success: false, valid: false, message: 'Certificate not found.' });
    res.json({ success: true, valid: true, certificate: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── SEND EMAIL ────────────────────────────────────────────────────────
exports.sendEmail = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    const cert = rows[0];
    const pdfFull   = cert.pdf_path   ? path.join(__dirname, '../uploads', cert.pdf_path)   : null;
    const imageFull = cert.image_path ? path.join(__dirname, '../uploads', cert.image_path) : null;

    await sendCertificateEmail({
      to: cert.email,
      certificateData: { ...cert, verification_url: cert.verification_url || `${BASE_URL()}/api/certificates/verify/${cert.certificate_id}` },
      pdfPath:   pdfFull   && fs.existsSync(pdfFull)   ? pdfFull   : null,
      imagePath: imageFull && fs.existsSync(imageFull) ? imageFull : null,
    });

    await db.query(
      `INSERT INTO email_logs (certificate_id, recipient_name, email, subject, status) VALUES (?,?,?,?,?)`,
      [cert.id, cert.student_name, cert.email, 'Your Certificate — Cloud Space Designs', 'sent']
    );
    await db.query("UPDATE certificates SET status='sent' WHERE id=?", [cert.id]);

    res.json({ success: true, message: `Email sent to ${cert.email}` });
  } catch (err) {
    console.error('Send email error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── EXPORT CSV ────────────────────────────────────────────────────────
exports.exportCSV = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT certificate_id, student_name, course_name, email, certificate_type, status, DATE(created_at) as created_at FROM certificates ORDER BY created_at DESC'
    );
    const headers = ['certificate_id','student_name','course_name','email','certificate_type','status','created_at'];
    const lines = rows.map(r => headers.map(h => `"${(r[h]||'').toString().replace(/"/g,'""')}"`).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="certificates.csv"');
    res.send([headers.join(','), ...lines].join('\n'));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE ────────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Not found.' });

    ['pdf_path','image_path'].forEach(field => {
      if (rows[0][field]) {
        const full = path.join(__dirname, '../uploads', rows[0][field]);
        if (fs.existsSync(full)) { try { fs.unlinkSync(full); } catch {} }
      }
    });

    await db.query('DELETE FROM certificates WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Certificate deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DASHBOARD STATS ───────────────────────────────────────────────────
exports.stats = async (req, res) => {
  try {
    const [[{ total_certs }]]      = await db.query('SELECT COUNT(*) as total_certs FROM certificates');
    const [[{ emails_sent }]]      = await db.query("SELECT COUNT(*) as emails_sent FROM email_logs WHERE status='sent'");
    const [[{ active_templates }]] = await db.query('SELECT COUNT(*) as active_templates FROM templates WHERE is_active=1');
    const [[{ this_month }]]       = await db.query("SELECT COUNT(*) as this_month FROM certificates WHERE MONTH(created_at)=MONTH(NOW()) AND YEAR(created_at)=YEAR(NOW())");
    const [[{ failed_emails }]]    = await db.query("SELECT COUNT(*) as failed_emails FROM email_logs WHERE status='failed'");
    const [recent] = await db.query(
      `SELECT c.*, t.template_name FROM certificates c LEFT JOIN templates t ON c.template_id = t.id ORDER BY c.created_at DESC LIMIT 5`
    );
    res.json({ success: true, stats: { total_certs, emails_sent, active_templates, this_month, failed_emails }, recent });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};