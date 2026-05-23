// backend/services/pdfService.js
// Font strategy: @fontsource/poppins + @fontsource/montserrat (npm install)
// Both embedded as base64 — no network needed in Puppeteer

const puppeteer = require('puppeteer');
const path      = require('path');
const fs        = require('fs');

// ─────────────────────────────────────────────────────────────
// DEFAULT LAYOUT — pixel-perfect for Certificate_Final.png
// Canvas: 1600 × 1131 px
// ─────────────────────────────────────────────────────────────
const DEFAULT_LAYOUT = {
  canvas_width:  1600,
  canvas_height: 1131,

  // ── Certificate title ──────────────────────────────
  // "Certificate of Completion" — bold black, centered
  // type_y: 195, type_font_size: 68, type_font_color: '#000000',
  // type_font_weight: '700', type_text_align: 'center',

  // ── Subheading ─────────────────────────────────────
  // "This certificate is proudly presented to"
  presented_y: 295,
  subheading_text: 'This certificate is proudly presented to',

  // ── Student name ───────────────────────────────────
  // Blue, uppercase, wide spacing
  name_y: 355, name_font_size: 72, name_font_color: '#2f6edb',
  name_font_weight: '700', name_text_align: 'center',
  name_text_transform: 'uppercase', name_letter_spacing: '4px',

  // ── "for successfully completing the" ──────────────
  completing_y: 470,

  // ── Course name ────────────────────────────────────────────────────
  // Heavy bold black
  // course_y: 528, course_font_size: 56, course_font_color: '#000000',
  // course_font_weight: '700', course_text_align: 'center',

  // ── Description paragraph ──────────────────────────
  // Moved up since tech/AI rows removed — sits directly below course name
  desc_y: 650,

  // ── Issued date — bottom left ──────────────────────
  date_x: 130, date_y: 920, date_font_size: 24, date_font_color: '#555555',

  // ── Certificate ID — bottom left ───────────────────
  cert_id_x: 130, cert_id_y: 960, cert_id_font_size: 24, cert_id_font_color: '#555555',

  // ── Logo — top left corner ─────────────────────────
  logo_x: 160, logo_y: 140, logo_width: 180, logo_height: 90,

  // ── Signature — bottom right ───────────────────────
  signature_x: 1240, signature_y: 860, signature_width: 200, signature_height: 80,

  // ── Instructor name ────────────────────────────────
  instructor_x: 1240, instructor_y: 960,
  instructor_font_size: 28, instructor_font_color: '#111111', instructor_font_weight: '600',

  // ── Instructor role ────────────────────────────────
  role_x: 1240, role_y: 998, role_font_size: 22, role_font_color: '#555555',
};

const CERT_TYPE_TITLES = {
  completion:  'Certificate of Completion',
  internship:  'Certificate of Internship',
  achievement: 'Certificate of Achievement',
};

const INSTRUCTOR_ROLES = {
  completion:  'Managing Director',
  internship:  'Internship Mentor',
  achievement: 'Program Director',
};

// ─────────────────────────────────────────────────────────────
// FONT LOADING — Poppins (primary) + Montserrat (fallback)
// ─────────────────────────────────────────────────────────────
const FONT_VARIANTS = [
  { weight: 400, style: 'normal' },
  { weight: 500, style: 'normal' },
  { weight: 600, style: 'normal' },
  { weight: 700, style: 'normal' },
  { weight: 800, style: 'normal' },
  { weight: 400, style: 'italic' },
];

function getPoppinsCandidates(weight, style) {
  const s = style === 'italic' ? 'italic' : 'normal';
  return [
    path.join(__dirname, `../node_modules/@fontsource/poppins/files/poppins-latin-${weight}-${s}.woff2`),
    path.join(__dirname, `../fonts/poppins-${weight}-${s}.woff2`),
  ];
}

function getMontserratCandidates(weight, style) {
  const s = style === 'italic' ? 'italic' : 'normal';
  return [
    path.join(__dirname, `../node_modules/@fontsource/montserrat/files/montserrat-latin-${weight}-${s}.woff2`),
    path.join(__dirname, `../fonts/montserrat-${weight}-${s}.woff2`),
  ];
}

function buildFontFaceCSS() {
  const faces = [];
  const load = (name, getCandidates) => {
    for (const { weight, style } of FONT_VARIANTS) {
      const found = getCandidates(weight, style).find(p => fs.existsSync(p));
      if (found) {
        try {
          const b64 = fs.readFileSync(found).toString('base64');
          faces.push(`@font-face{font-family:'${name}';font-weight:${weight};font-style:${style};font-display:block;src:url('data:font/woff2;base64,${b64}') format('woff2');}`);
        } catch(e) { console.warn(`${name} ${weight} read error:`, e.message); }
      } else {
        console.warn(`⚠️  ${name} ${weight} ${style} not found — run: npm install`);
      }
    }
  };
  load('Poppins',    getPoppinsCandidates);
  load('Montserrat', getMontserratCandidates);
  if (!faces.length) return null;
  console.log(`✅ Embedded ${faces.length} font variants`);
  return faces.join('\n');
}

let _fontCache;
function getCachedFontCSS() {
  if (_fontCache === undefined) _fontCache = buildFontFaceCSS();
  return _fontCache;
}
function resetFontCache() { _fontCache = undefined; }

// ─────────────────────────────────────────────────────────────
// IMAGE INLINING — read local file → base64 data URI
// ─────────────────────────────────────────────────────────────
function inlineImage(relPath, subdir) {
  if (!relPath) return null;
  const base = path.join(__dirname, '../uploads');
  const full = subdir ? path.join(base, subdir, relPath) : path.join(base, relPath);
  if (!fs.existsSync(full)) return null;
  const ext = path.extname(relPath).slice(1).toLowerCase().replace('jpg','jpeg') || 'png';
  return `data:image/${ext};base64,${fs.readFileSync(full).toString('base64')}`;
}

// ─────────────────────────────────────────────────────────────
// CONDITIONAL BLOCK RESOLVER  {{#tag}}...{{/tag}}
// ─────────────────────────────────────────────────────────────
function resolveBlock(html, tag, show) {
  const rx = new RegExp(`{{#${tag}}}([\\s\\S]*?){{/${tag}}}`, 'g');
  return show ? html.replace(rx, '$1') : html.replace(rx, '');
}

// ─────────────────────────────────────────────────────────────
// SANITIZE DOTS
// Fixes U+00B7 middle-dot corruption caused by DB charset mismatches.
// When · is stored in a latin1/utf8 column and read back, it returns
// as garbled sequences like "┤À", "Ã—", "\xC2\xB7" etc.
// This normalises all known corruption patterns back to clean ·
// ─────────────────────────────────────────────────────────────
function sanitizeDots(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    // Explicitly re-decode common double-encoded sequences:
    // latin1 misread of UTF-8 bytes C2 B7 (the middot U+00B7)
    .replace(/\u00C2\u00B7/g, '\u00B7')   // Â· → ·
    .replace(/\xC2\xB7/g,    '\u00B7')   // raw bytes
    // Other observed corruption strings from MySQL charset issues:
    .replace(/┤À/g,  '\u00B7')
    .replace(/Ã—/g,  '\u00B7')
    .replace(/â€¢/g, '\u00B7')
    // Strip any leftover non-ASCII chars that aren't the middot itself
    // (only between word characters — avoids stripping meaningful unicode)
    .replace(/(?<=[A-Za-z0-9.])[\x80-\xBF\xC0-\xC1\xF5-\xFF]+(?=[A-Za-z0-9 ])/g, '')
    .replace(/ {2,}/g, ' ')
    .trim();
}

// ─────────────────────────────────────────────────────────────
// TECH LINE HTML BUILDER
// Converts "M MongoDB · E Express.js · R React · N Node.js · P PostgreSQL"
// into HTML with colored bold initials
// ─────────────────────────────────────────────────────────────
function buildTechLineHTML(techLine) {
  if (!techLine) return '';
  // Sanitize any DB corruption first, then split on middle-dot or bullet
  const clean = sanitizeDots(techLine);
  const segments = clean.split(/\s*[\u00B7\u2022\u00b7]\s*/).map(s => s.trim()).filter(Boolean);
  return segments.map(segment => {
    const parts = segment.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      const initial = parts[0];
      const rest    = parts.slice(1).join(' ');
      return `<span class="tech-initial">${initial}</span>${rest}`;
    }
    return segment;
  }).join(' <span style="color:#1f3b77; margin:0 6px;">&middot;</span> ');
}

// ─────────────────────────────────────────────────────────────
// BUILD CERTIFICATE HTML
// ─────────────────────────────────────────────────────────────
function buildCertHTML(certData, layout, bgDataURI, logoDataURI, sigDataURI) {
  const L = { ...DEFAULT_LAYOUT, ...layout };

  const formattedDate = new Date(certData.completion_date + 'T00:00:00')
    .toLocaleDateString('en-US', { year: 'numeric', month: 'long' });

  // Font CSS block
  const fontCSS = getCachedFontCSS();
  const fontBlock = fontCSS
    ? `<style>\n${fontCSS}\n</style>`
    : `<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>`;

  let html = fs.readFileSync(path.join(__dirname, '../utils/certificateTemplate.html'), { encoding: 'utf8' });

  // Inject fonts
  html = html.replace('{{FONT_DECLARATION}}', fontBlock);

  // Resolve conditional blocks
  html = resolveBlock(html, 'has_bg',        !!bgDataURI);
  html = resolveBlock(html, 'has_logo',      !!logoDataURI);
  html = resolveBlock(html, 'has_signature', !!sigDataURI);

  // Variable map
  const vars = {
    canvas_width:   L.canvas_width,
    canvas_height:  L.canvas_height,

    // Title
    cert_type_title:  CERT_TYPE_TITLES[certData.certificate_type] || CERT_TYPE_TITLES.completion,
    type_y:           L.type_y,
    type_font_size:   L.type_font_size,
    type_font_color:  L.type_font_color,
    type_font_weight: L.type_font_weight || '700',
    type_text_align:  L.type_text_align  || 'center',

    // Subheading
    presented_y:    L.presented_y,
    subheading_text: L.subheading_text || 'This certificate is proudly presented to',

    // Student name
    student_name:        certData.student_name,
    name_y:              L.name_y,
    name_font_size:      L.name_font_size,
    name_font_color:     L.name_font_color,
    name_font_weight:    L.name_font_weight    || '700',
    name_text_align:     L.name_text_align     || 'center',
    name_text_transform: L.name_text_transform || 'uppercase',
    name_letter_spacing: L.name_letter_spacing || '4px',

    // Completing
    completing_y: L.completing_y,

    // Course
    course_name:        certData.course_name,
    course_y:           L.course_y,
    course_font_size:   L.course_font_size,
    course_font_color:  L.course_font_color,
    course_font_weight: L.course_font_weight || '700',
    course_text_align:  L.course_text_align  || 'center',

    // Description
    desc_y: L.desc_y,

    // Date
    completion_date: formattedDate,
    date_x:          L.date_x,
    date_y:          L.date_y,
    date_font_size:  L.date_font_size,
    date_font_color: L.date_font_color,

    // Cert ID
    certificate_id:     certData.certificate_id,
    cert_id_x:          L.cert_id_x,
    cert_id_y:          L.cert_id_y,
    cert_id_font_size:  L.cert_id_font_size,
    cert_id_font_color: L.cert_id_font_color,

    // Logo
    logo_src:    logoDataURI || '',
    logo_x:      L.logo_x,
    logo_y:      L.logo_y,
    logo_width:  L.logo_width,
    logo_height: L.logo_height,

    // Signature
    signature_src:    sigDataURI || '',
    signature_x:      L.signature_x,
    signature_y:      L.signature_y,
    signature_width:  L.signature_width,
    signature_height: L.signature_height,

    // Instructor
    instructor_name:        certData.instructor_name || 'Lakshmanan M',
    instructor_x:           L.instructor_x,
    instructor_y:           L.instructor_y,
    instructor_font_size:   L.instructor_font_size,
    instructor_font_color:  L.instructor_font_color,
    instructor_font_weight: L.instructor_font_weight || '600',

    // Role
    instructor_role: certData.instructor_role || INSTRUCTOR_ROLES[certData.certificate_type] || 'Managing Director',
    role_x:          L.role_x,
    role_y:          L.role_y,
    role_font_size:  L.role_font_size,
    role_font_color: L.role_font_color,

    background_src: bgDataURI || '',
  };

  for (const [key, val] of Object.entries(vars)) {
    html = html.replace(new RegExp(`{{${key}}}`, 'g'), String(val ?? ''));
  }

  return html;
}

// ─────────────────────────────────────────────────────────────
// GENERATE PDF + PNG FILES
// ─────────────────────────────────────────────────────────────
async function generateCertificateFiles(certData, layout = {}, templateFiles = {}) {
  const { certificate_id } = certData;

  const bgDataURI   = templateFiles.background_image ? inlineImage(templateFiles.background_image, 'templates') : null;
  const logoDataURI = templateFiles.logo_image       ? inlineImage(templateFiles.logo_image,       'templates') : null;
  const sigDataURI  = templateFiles.signature_image  ? inlineImage(templateFiles.signature_image,  'templates') : null;

  const L    = { ...DEFAULT_LAYOUT, ...layout };
  const html = buildCertHTML(certData, L, bgDataURI, logoDataURI, sigDataURI);

  const outputDir = path.join(__dirname, '../uploads/certificates');
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const pdfFile = `cert_${certificate_id}.pdf`;
  const pngFile = `cert_${certificate_id}.png`;
  const pdfPath = path.join(outputDir, pdfFile);
  const pngPath = path.join(outputDir, pngFile);

  const W = L.canvas_width;
  const H = L.canvas_height;

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage',
           '--disable-gpu','--font-render-hinting=none','--disable-web-security'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    // Ensure fonts and encoding are fully applied
    await page.evaluate(() => {
      document.documentElement.lang = 'en';
      return document.fonts.ready;
    });
    await new Promise(r => setTimeout(r, 600));

    await page.pdf({
      path: pdfPath, width: `${W}px`, height: `${H}px`,
      printBackground: true,
      margin: { top:'0', right:'0', bottom:'0', left:'0' },
    });
    console.log(`✅ PDF: ${pdfPath}`);

    await page.screenshot({ path: pngPath, type: 'png', clip: { x:0, y:0, width:W, height:H } });
    console.log(`✅ PNG: ${pngPath}`);

    return {
      pdfPath, pngPath,
      pdfRelative: `certificates/${pdfFile}`,
      pngRelative: `certificates/${pngFile}`,
      layoutUsed: L,
    };
  } finally {
    await browser.close();
  }
}

// Preview HTML only (no file writing)
function buildPreviewHTML(certData, layout = {}, templateFiles = {}) {
  const bgDataURI   = templateFiles.background_image ? inlineImage(templateFiles.background_image, 'templates') : null;
  const logoDataURI = templateFiles.logo_image       ? inlineImage(templateFiles.logo_image,       'templates') : null;
  const sigDataURI  = templateFiles.signature_image  ? inlineImage(templateFiles.signature_image,  'templates') : null;
  return buildCertHTML(certData, { ...DEFAULT_LAYOUT, ...layout }, bgDataURI, logoDataURI, sigDataURI);
}

// Backward-compat alias
async function generateCertificatePDF(data) {
  const r = await generateCertificateFiles(data, {}, {
    background_image: data.background_image,
    logo_image:       data.logo_image,
    signature_image:  data.signature_image,
  });
  return { filePath: r.pdfPath, fileName: path.basename(r.pdfPath), relativePath: r.pdfRelative, pngPath: r.pngPath, pngRelative: r.pngRelative };
}

module.exports = { generateCertificateFiles, generateCertificatePDF, buildPreviewHTML, resetFontCache, DEFAULT_LAYOUT, CERT_TYPE_TITLES, INSTRUCTOR_ROLES };