// backend/controllers/emailLogController.js
const db = require('../config/db');

// ── GET ALL logs (paginated + filterable) ─────────────────────
exports.getAll = async (req, res) => {
  try {
    const page   = parseInt(req.query.page   || 1);
    const limit  = parseInt(req.query.limit  || 10);
    const search = req.query.search || '';
    const status = req.query.status || '';
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];
    if (search) {
      where += ' AND (el.email LIKE ? OR el.recipient_name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) { where += ' AND el.status=?'; params.push(status); }

    const [rows] = await db.query(
      `SELECT el.*, c.certificate_id, c.course_name, c.certificate_type
       FROM email_logs el
       LEFT JOIN certificates c ON el.certificate_id = c.id
       ${where} ORDER BY el.sent_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM email_logs el ${where}`, params
    );

    res.json({
      success: true,
      data: rows,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET stats ─────────────────────────────────────────────────
exports.stats = async (req, res) => {
  try {
    const [[{ total }]]   = await db.query('SELECT COUNT(*) as total FROM email_logs');
    const [[{ sent }]]    = await db.query("SELECT COUNT(*) as sent FROM email_logs WHERE status='sent'");
    const [[{ opened }]]  = await db.query("SELECT COUNT(*) as opened FROM email_logs WHERE status='opened'");
    const [[{ failed }]]  = await db.query("SELECT COUNT(*) as failed FROM email_logs WHERE status='failed'");
    res.json({ success: true, stats: { total, sent, opened, failed } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
