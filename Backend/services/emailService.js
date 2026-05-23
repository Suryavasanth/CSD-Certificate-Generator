// backend/services/emailService.js
const nodemailer = require('nodemailer');
const path       = require('path');
require('dotenv').config();


// ── Create transporter ────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: { rejectUnauthorized: false },
});

// ── Verify SMTP connection on startup ─────────────────────────
transporter.verify((err) => {
  if (err) {
    console.warn('⚠️  SMTP not connected:', err.message);
    console.warn('    → Check SMTP_USER and SMTP_PASS in .env');
  } else {
    console.log('✅  SMTP ready — emails will send');
  }
});



// ── Professional email HTML ───────────────────────────────────
function buildEmailHTML({ student_name, course_name, completion_date, certificate_id, certificate_type, verification_url }) {

  const typeLabels = {
    completion:  'Course Completion Certificate',
    internship:  'Internship Certificate',
    achievement: 'Achievement Certificate',
  };

  let formattedDate = "";

  if (completion_date) {
    const date = new Date(completion_date);
    if (!isNaN(date)) {
      formattedDate = date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC"
      });
    }
  }
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Your Certificate — Cloud Space Designs</title>
</head>
<body style="margin:0;padding:0;background:#f6f8f8;font-family:'Helvetica Neue',Arial,sans-serif;">

  <!-- Wrapper -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8f8;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0dbdc9 0%,#087080 100%);padding:40px 48px;text-align:center;">
              <table cellpadding="0" cellspacing="0" style="margin:0 auto 16px;">
                <tr>
                  <td style="background:rgb(255, 255, 255);border:2px solid rgba(255,255,255,0.3);border-radius:12px;width:52px;height:52px;text-align:center;vertical-align:middle;">
                    <span style="font-size:24px;"><img src="cid:companylogo" width="60" height="50" /></span>
                  </td>
                </tr>
              </table>
              <div style="color:#ffffff;font-size:22px;font-weight:900;letter-spacing:-0.5px;">Cloud Space Designs</div>
              <div style="color:rgba(255,255,255,0.75);font-size:13px;margin-top:4px;letter-spacing:0.15em;text-transform:uppercase;">Certificate Management Platform</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 48px;">
              <p style="font-size:16px;color:#475569;margin:0 0 6px;">Hello, <strong style="color:#0f172a;">${student_name}</strong> 👋</p>
              <h1 style="font-size:26px;font-weight:900;color:#0f172a;margin:0 0 16px;line-height:1.2;">
                Congratulations on your ${typeLabels[certificate_type] || 'Certificate'}!
              </h1>
              <p style="font-size:15px;color:#64748b;line-height:1.7;margin:0 0 28px;">
                We are delighted to inform you that you have successfully completed
                <strong style="color:#0f172a;">${course_name}</strong>.
                Your certificate is attached to this email as a PDF document.
              </p>

              <!-- Certificate info card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:12px;margin-bottom:28px;">
                <tr>
                  <td style="padding:24px 28px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#64748b;font-weight:600;width:160px;">Certificate ID</td>
                        <td style="padding:6px 0;font-size:13px;color:#0f172a;font-family:monospace;font-weight:700;">${certificate_id}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#64748b;font-weight:600;">Recipient</td>
                        <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:700;">${student_name}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#64748b;font-weight:600;">Course</td>
                        <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:700;">${course_name}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#64748b;font-weight:600;">Completion Date</td>
                        <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:700;">${formattedDate}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              ${/*<table cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
                <tr>
                  <td style="background:#0dbdc9;border-radius:10px;padding:14px 32px;text-align:center;">
                    <a href="${verification_url || '#'}" style="color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;display:block;">
                      🔗 Verify Certificate Online
                    </a>
                  </td>
                </tr>
              </table>*/''}

              <p style="font-size:14px;color:#94a3b8;line-height:1.6;margin:0;">
                Your certificate PDF is attached to this email. You can share it on LinkedIn or other platforms.
                If you have any questions, please contact us at
                <a href="mailto:support@cloudspacedesigns.com" style="color:#0dbdc9;">support@cloudspacedesigns.com</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:24px 48px;text-align:center;">
              <p style="font-size:12px;color:#94a3b8;margin:0;">
                © 2026 Cloud Space Designs. All rights reserved.
              </p>
              <p style="font-size:11px;color:#cbd5e1;margin:6px 0 0;">
                This email was sent automatically. Certificate ID: ${certificate_id}
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── Send certificate email ─────────────────────────────────────
// Now accepts both pdfPath and imagePath (PNG preview)
async function sendCertificateEmail({ to, certificateData, pdfPath, imagePath }) {
  const typeLabel = certificateData.certificate_type === 'internship'  ? 'Internship'
                  : certificateData.certificate_type === 'achievement'  ? 'Achievement'
                  : 'Course Completion';
  const subject = `Your ${typeLabel} Certificate — Cloud Space Designs`;

  const attachments = [];

  attachments.push({
  filename: 'csd_logo.png',
  path: path.join(__dirname, '../assets/csd_logo.png'),
  cid: 'companylogo'
});

  // Attach PDF
  if (pdfPath && require('fs').existsSync(pdfPath)) {
    attachments.push({
      filename:    `${certificateData.certificate_id}.pdf`,
      path:        pdfPath,
      contentType: 'application/pdf',
    });
  }

  // Attach PNG preview image as inline + attachment
  if (imagePath && require('fs').existsSync(imagePath)) {
    attachments.push({
      filename:    `${certificateData.certificate_id}_preview.png`,
      path:        imagePath,
      cid:         'cert_preview_image',   // for inline embedding in email body
      contentType: 'image/png',
    });
  }

  const mailOptions = {
    from:    process.env.EMAIL_FROM || 'Cloud Space Designs <noreply@cloudspacedesigns.com>',
    to,
    subject,
    html:    buildEmailHTML(certificateData),
    attachments,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log(`✅ Email sent to ${to} — Message ID: ${info.messageId}`);
  return info;
}

module.exports = { sendCertificateEmail, transporter };
