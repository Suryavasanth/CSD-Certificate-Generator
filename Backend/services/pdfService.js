// backend/services/pdfService.js
//
// Font loading strategy (in order of priority):
//  1. @fontsource/montserrat npm package  → always available after npm install
//  2. backend/fonts/ directory            → from manual downloadFonts.js
//  3. Inline CDN fetch at startup         → one-time download on server start
//  4. System sans-serif fallback          → last resort, metrics may differ
//
// Strategy 1 is the PRIMARY path. Run: npm install
// The fonts ship inside node_modules/@fontsource/montserrat/files/

const puppeteer = require('puppeteer');
const path      = require('path');
const fs        = require('fs');

// ─────────────────────────────────────────────────────────────
// DEFAULT LAYOUT — pixel-perfect coordinates for the
// CloudSpaceDesign A4 landscape certificate (1600 × 1131 px)
// Reference: A4_-_9.png
// ─────────────────────────────────────────────────────────────
const DEFAULT_LAYOUT = {
  canvas_width: 1600, canvas_height: 1131,

  // Certificate type title — "Certificate of Completion"
  // Reference: large, semi-bold, centered, ~265px from top
  type_y: 268, type_font_size: 62, type_font_color: '#111111',
  type_font_weight: '600', type_text_align: 'center',

  // "Presented to" — smaller, dark, centered
  // Reference: ~355px from top
  presented_y: 372,

  // Student name — "SURYA . P" — blue, very wide letter-spacing
  // Reference: ~420px from top, big, bold
  name_y: 420, name_font_size: 76, name_font_color: '#2f6edb',
  name_font_weight: '800', name_text_align: 'center',
  name_text_transform: 'uppercase', name_letter_spacing: '0.14em',

  // "for successfully completing the"
  // Reference: ~540px from top
  completing_y: 548,

  // Course name — "MERN Stack Development" — heavy bold black
  // Reference: ~600px from top, thick font
  course_y: 606, course_font_size: 54, course_font_color: '#111111',
  course_font_weight: '900', course_text_align: 'center',

  // Description paragraph
  // Reference: ~690px from top
  desc_y: 696,

  // Issued-on date — bottom left, with generous line spacing
  // Reference: ~868px
  date_x: 130, date_y: 868, date_font_size: 24, date_font_color: '#555555',

  // Certificate ID — bottom left, 40px below date
  // Reference: ~910px (40px gap from date line)
  cert_id_x: 130, cert_id_y: 910, cert_id_font_size: 24, cert_id_font_color: '#555555',

  // Logo — top center, smaller and slightly lower
  // Reference: ~55px from top, ~110px wide
  logo_x: 745, logo_y: 55, logo_width: 110, logo_height: 90,

  // Signature — larger, higher up on right side
  // Reference: ~740px from top, wider
  signature_x: 1060, signature_y: 748, signature_width: 210, signature_height: 90,

  // Instructor name — right side, below signature
  // Reference: bold, ~860px from top
  instructor_x: 1060, instructor_y: 858,
  instructor_font_size: 28, instructor_font_color: '#111111', instructor_font_weight: '700',

  // Instructor role — right side, below name
  // Reference: grey, ~896px from top
  role_x: 1060, role_y: 896, role_font_size: 22, role_font_color: '#666666',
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
// Both ship via @fontsource npm packages after npm install
// ─────────────────────────────────────────────────────────────

const FONT_VARIANTS = [
  { weight: 400, style: 'normal' },
  { weight: 500, style: 'normal' },
  { weight: 600, style: 'normal' },
  { weight: 700, style: 'normal' },
  { weight: 800, style: 'normal' },
  { weight: 400, style: 'italic' },
];

// Poppins candidates (primary font)
function getPoppinsCandidates(weight, style) {
  const stylePart = style === 'italic' ? 'italic' : 'normal';
  return [
    path.join(__dirname, `../node_modules/@fontsource/poppins/files/poppins-latin-${weight}-${stylePart}.woff2`),
    path.join(__dirname, `../fonts/poppins-${weight}-${stylePart}.woff2`),
  ];
}

// Montserrat candidates (fallback font)
function getMontserratCandidates(weight, style) {
  const stylePart = style === 'italic' ? 'italic' : 'normal';
  return [
    path.join(__dirname, `../node_modules/@fontsource/montserrat/files/montserrat-latin-${weight}-${stylePart}.woff2`),
    path.join(__dirname, `../fonts/montserrat-${weight}-${stylePart}.woff2`),
  ];
}

function buildFontFaceCSS() {
  const faces = [];

  // Load Poppins
  for (const { weight, style } of FONT_VARIANTS) {
    const found = getPoppinsCandidates(weight, style).find(p => fs.existsSync(p));
    if (found) {
      try {
        const b64 = fs.readFileSync(found).toString('base64');
        faces.push(`@font-face {
  font-family: 'Poppins';
  font-weight: ${weight};
  font-style: ${style};
  font-display: block;
  src: url('data:font/woff2;base64,${b64}') format('woff2');
}`);
      } catch(e) { console.warn(`Poppins ${weight} ${style} read error:`, e.message); }
    } else {
      console.warn(`⚠️  Poppins ${weight} ${style} not found. Run: npm install`);
    }
  }

  // Load Montserrat as fallback
  for (const { weight, style } of FONT_VARIANTS) {
    const found = getMontserratCandidates(weight, style).find(p => fs.existsSync(p));
    if (found) {
      try {
        const b64 = fs.readFileSync(found).toString('base64');
        faces.push(`@font-face {
  font-family: 'Montserrat';
  font-weight: ${weight};
  font-style: ${style};
  font-display: block;
  src: url('data:font/woff2;base64,${b64}') format('woff2');
}`);
      } catch(e) { console.warn(`Montserrat ${weight} ${style} read error:`, e.message); }
    }
  }

  if (!faces.length) return null;
  console.log(`✅ Embedded ${faces.length} font variants (Poppins + Montserrat)`);
  return faces.join('\n');
}

// Cache font CSS after first build (avoid re-reading files on every certificate)
let _fontCSSCache = undefined;
function getCachedFontCSS() {
  if (_fontCSSCache === undefined) {
    _fontCSSCache = buildFontFaceCSS();
  }
  return _fontCSSCache;
}

// Reset cache (useful if fonts are installed after server start)
function resetFontCache() { _fontCSSCache = undefined; }

// ─────────────────────────────────────────────────────────────
// IMAGE INLINING — base64 encode local image files
// ─────────────────────────────────────────────────────────────
function inlineImage(relPath, subdir) {
  if (!relPath) return null;
  const uploadsDir = path.join(__dirname, '../uploads');
  const full = subdir
    ? path.join(uploadsDir, subdir, relPath)
    : path.join(uploadsDir, relPath);
  if (!fs.existsSync(full)) return null;
  const ext = path.extname(relPath).slice(1).toLowerCase().replace('jpg', 'jpeg') || 'png';
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:image/${ext};base64,${b64}`;
}

// ─────────────────────────────────────────────────────────────
// TEMPLATE HELPERS
// ─────────────────────────────────────────────────────────────
function resolveBlock(html, tag, show) {
  const rx = new RegExp(`{{#${tag}}}([\\s\\S]*?){{/${tag}}}`, 'g');
  return show ? html.replace(rx, '$1') : html.replace(rx, '');
}

// ─────────────────────────────────────────────────────────────
// BUILD CERTIFICATE HTML
// ─────────────────────────────────────────────────────────────
function buildCertHTML(certData, layout, bgDataURI, logoDataURI, sigDataURI) {
  const L = { ...DEFAULT_LAYOUT, ...layout };

  // Derived Y positions (same formula as CertPreview.jsx — MUST stay in sync)
  const presentedY  = L.presented_y  || (L.name_y - 70);
  const completingY = L.completing_y || (L.name_y + Number(L.name_font_size) + 24);
  const descY       = L.desc_y       || (L.course_y + Number(L.course_font_size) + 30);

  const formattedDate = new Date(certData.completion_date + 'T00:00:00')
    .toLocaleDateString('en-US', { year:'numeric', month:'long'});

  // Build font <style> block
  const fontCSS  = getCachedFontCSS();
  const fontBlock = fontCSS
    ? `<style>\n${fontCSS}\n</style>`
    : `<!-- WARNING: Local Montserrat fonts not found. Run: npm install -->
       <link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,600&display=swap" rel="stylesheet"/>`;

  const templatePath = path.join(__dirname, '../utils/certificateTemplate.html');
  let html = fs.readFileSync(templatePath, 'utf8');

  // Inject font block
  html = html.replace('{{FONT_DECLARATION}}', fontBlock);

  // Resolve conditional blocks
  html = resolveBlock(html, 'has_bg',        !!bgDataURI);
  html = resolveBlock(html, 'has_logo',      !!logoDataURI);
  html = resolveBlock(html, 'has_signature', !!sigDataURI);

  // Variable substitution map
  const vars = {
    canvas_width:  L.canvas_width,
    canvas_height: L.canvas_height,

    // Type title
    cert_type_title:  CERT_TYPE_TITLES[certData.certificate_type] || CERT_TYPE_TITLES.completion,
    type_y:           L.type_y,
    type_font_size:   L.type_font_size,
    type_font_color:  L.type_font_color,
    type_font_weight: L.type_font_weight || 'bold',
    type_text_align:  L.type_text_align  || 'center',

    presented_y: presentedY,

    // Student name
    student_name:        certData.student_name,
    name_y:              L.name_y,
    name_font_size:      L.name_font_size,
    name_font_color:     L.name_font_color,
    name_font_weight:    L.name_font_weight  || '800',
    name_text_align:     L.name_text_align   || 'center',
    name_text_transform: L.name_text_transform || 'uppercase',
    name_letter_spacing: L.name_letter_spacing || '0.06em',

    completing_y: completingY,

    // Course
    course_name:        certData.course_name,
    course_y:           L.course_y,
    course_font_size:   L.course_font_size,
    course_font_color:  L.course_font_color,
    course_font_weight: L.course_font_weight || '800',
    course_text_align:  L.course_text_align  || 'center',

    desc_y: descY,

    // Date
    completion_date:  formattedDate,
    date_x:           L.date_x,
    date_y:           L.date_y,
    date_font_size:   L.date_font_size,
    date_font_color:  L.date_font_color,

    // Cert ID
    certificate_id:     certData.certificate_id,
    cert_id_x:          L.cert_id_x,
    cert_id_y:          L.cert_id_y,
    cert_id_font_size:  L.cert_id_font_size,
    cert_id_font_color: L.cert_id_font_color,

    // Logo
    logo_src:    logoDataURI || '',
    logo_x:      L.logo_x,  logo_y:      L.logo_y,
    logo_width:  L.logo_width, logo_height: L.logo_height,

    // Signature
    signature_src:    sigDataURI || '',
    signature_x:      L.signature_x,  signature_y:      L.signature_y,
    signature_width:  L.signature_width, signature_height: L.signature_height,

    // Instructor
    instructor_name:        certData.instructor_name || 'Lakshmanan M',
    instructor_x:           L.instructor_x,
    instructor_y:           L.instructor_y,
    instructor_font_size:   L.instructor_font_size,
    instructor_font_color:  L.instructor_font_color,
    instructor_font_weight: L.instructor_font_weight || '700',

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
// MAIN EXPORT: generate PDF + PNG files
// ─────────────────────────────────────────────────────────────
async function generateCertificateFiles(certData, layout = {}, templateFiles = {}) {
  const { certificate_id } = certData;

  const bgDataURI   = templateFiles.background_image ? inlineImage(templateFiles.background_image, 'templates') : null;
  const logoDataURI = templateFiles.logo_image       ? inlineImage(templateFiles.logo_image,       'templates') : null;
  const sigDataURI  = templateFiles.signature_image  ? inlineImage(templateFiles.signature_image,  'templates') : null;

  const L   = { ...DEFAULT_LAYOUT, ...layout };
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
    args: [
      '--no-sandbox', '--disable-setuid-sandbox',
      '--disable-dev-shm-usage', '--disable-gpu',
      '--font-render-hinting=none',
      '--disable-web-security',
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });

    // Use setContent — fonts are embedded as base64, no network needed
    await page.setContent(html, { waitUntil: 'domcontentloaded' });

    // Wait until ALL fonts are fully loaded and rendered
    await page.evaluate(() => document.fonts.ready);

    // Extra settle time for layout paint
    await new Promise(r => setTimeout(r, 500));

    // ── Generate PDF ─────────────────────────────────────
    await page.pdf({
      path: pdfPath,
      width:  `${W}px`,
      height: `${H}px`,
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    console.log(`✅ PDF: ${pdfPath}`);

    // ── Generate PNG (same viewport, same render) ────────
    await page.screenshot({
      path: pngPath,
      type: 'png',
      clip: { x: 0, y: 0, width: W, height: H },
    });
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

// Preview HTML only (no file writing — for /preview endpoint)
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
  return {
    filePath:     r.pdfPath,
    fileName:     path.basename(r.pdfPath),
    relativePath: r.pdfRelative,
    pngPath:      r.pngPath,
    pngRelative:  r.pngRelative,
  };
}

module.exports = {
  generateCertificateFiles,
  generateCertificatePDF,
  buildPreviewHTML,
  resetFontCache,
  DEFAULT_LAYOUT,
  CERT_TYPE_TITLES,
  INSTRUCTOR_ROLES,
};