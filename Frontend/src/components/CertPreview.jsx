// src/components/CertPreview.jsx
//
// ⚠️  LAYOUT RULE — must stay structurally identical to:
//     backend/utils/certificateTemplate.html
//
// Two field types (same as HTML template):
//
//   FC  "field centered"  → position:absolute; left:0; right:0
//       Centered text uses text-align, NOT a left-pixel value.
//       Used for: type title, "Presented to", student name,
//                 "completing the", course name, description.
//
//   FA  "field anchored"  → position:absolute; left:Xpx; top:Ypx
//       Used for: date, certId, instructor, role, logo, signature.
//
// Y-coordinate derivation MUST match pdfService.js exactly.
// Never change one without changing the other.

const DEFAULT_LAYOUT = {
  canvas_width: 1600, canvas_height: 1131,

  // Cert type title
  type_y: 268, type_font_size: 62, type_font_color: '#111111',
  type_font_weight: '600', type_text_align: 'center',

  // "Presented to"
  presented_y: 372,

  // Student name — wide letter-spacing, blue
  name_y: 420, name_font_size: 76, name_font_color: '#2f6edb',
  name_font_weight: '800', name_text_align: 'center',
  name_text_transform: 'uppercase', name_letter_spacing: '0.14em',

  // "for successfully completing the"
  completing_y: 548,

  // Course name — heavy bold black
  course_y: 606, course_font_size: 54, course_font_color: '#111111',
  course_font_weight: '600', course_text_align: 'center',

  // Description
  desc_y: 696,

  // Date — bottom left
  date_x: 130, date_y: 868, date_font_size: 24, date_font_color: '#555555',

  // Cert ID — bottom left, 42px below date
  cert_id_x: 130, cert_id_y: 910, cert_id_font_size: 24, cert_id_font_color: '#555555',

  // Logo — smaller, top center
  logo_x: 745, logo_y: 55, logo_width: 110, logo_height: 90,

  // Signature — larger, higher
  signature_x: 1060, signature_y: 748, signature_width: 210, signature_height: 90,

  // Instructor name
  instructor_x: 1060, instructor_y: 858,
  instructor_font_size: 28, instructor_font_color: '#111111', instructor_font_weight: '700',

  // Instructor role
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

// ── FC style — full-width centered (matches .fc in HTML template) ────
const FC = (top, extra = {}) => ({
  position: 'absolute',
  left: 0, right: 0,
  top,
  zIndex: 10,
  lineHeight: 1.2,
  ...extra,
});

// ── FA style — left-anchored (matches .fa in HTML template) ─────────
const FA = (left, top, extra = {}) => ({
  position: 'absolute',
  left, top,
  zIndex: 10,
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
  ...extra,
});

const FONT = "'Poppins', 'Montserrat', Arial, sans-serif";

const CertPreview = ({
  data        = {},
  layout      = {},
  logoSrc     = null,
  sigSrc      = null,
  bgSrc       = null,
  showGrid    = false,   // layout editor: show grid overlay
  activeField = null,    // layout editor: highlight this field
}) => {
  const {
    studentName    = 'STUDENT NAME',
    courseName     = 'Course / Program Name',
    completionDate = '',
    certType       = 'completion',
    instructorName = 'Lakshmanan M',
    instructorRole = '',
    certId         = '',
  } = data;

  const L = { ...DEFAULT_LAYOUT, ...layout };
  const W = L.canvas_width;
  const H = L.canvas_height;

  const typeTitle = CERT_TYPE_TITLES[certType] || CERT_TYPE_TITLES.completion;
  const role      = instructorRole || INSTRUCTOR_ROLES[certType] || INSTRUCTOR_ROLES.completion;

  const fmtDate = completionDate
    ? new Date(completionDate + 'T00:00:00')
        .toLocaleDateString('en-US', { year:'numeric', month:'long'})
    : 'April 2026';

  // ── Derived Y positions — MUST match pdfService.js ──────────────
  const presentedY  = L.presented_y  || (L.name_y - 70);
  const completingY = L.completing_y || (L.name_y + Number(L.name_font_size) + 24);
  const descY       = L.desc_y       || (L.course_y + Number(L.course_font_size) + 30);

  // ── Editor highlight helper ──────────────────────────────────────
  const hl = key => activeField === key
    ? { outline:'2px dashed #f59e0b', background:'rgba(245,158,11,.07)', borderRadius:2 }
    : {};

  return (
    <div style={{
      position: 'relative',
      width:  W,
      height: H,
      overflow: 'hidden',
      background: bgSrc ? 'transparent' : '#f4f9fd',
      fontFamily: FONT,
      WebkitFontSmoothing: 'antialiased',
      flexShrink: 0,
    }}>

      {/* Background image */}
      {bgSrc && (
        <img src={bgSrc} alt="" style={{
          position:'absolute', inset:0, width:'100%', height:'100%',
          objectFit:'cover', zIndex:0,
        }}/>
      )}

      {/* Grid overlay — editor mode only */}
      {showGrid && (
        <div style={{
          position:'absolute', inset:0, zIndex:1, pointerEvents:'none',
          backgroundImage:'linear-gradient(rgba(13,189,201,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(13,189,201,.07) 1px,transparent 1px)',
          backgroundSize:'50px 50px',
        }}/>
      )}

      {/* ── Logo (FA image) ─────────────────────────────── */}
      {logoSrc && (
        <img src={logoSrc} alt="logo" style={{
          ...FA(L.logo_x, L.logo_y),
          width: L.logo_width, height: L.logo_height,
          objectFit: 'contain',
          ...hl('logo'),
        }}/>
      )}

      {/* ── Certificate type title (FC) ──────────────────── */}
      <div style={{
        ...FC(L.type_y, {
          textAlign:  L.type_text_align  || 'center',
          fontSize:   L.type_font_size,
          fontWeight: L.type_font_weight || 'bold',
          color:      L.type_font_color,
          fontFamily: FONT,
        }),
        ...hl('type'),
      }}>
        {typeTitle}
      </div>

      {/* ── "Presented to" (FC) ──────────────────────────── */}
      <div style={FC(presentedY, {
        textAlign:  'center',
        fontSize:   28,
        fontWeight: 600,
        fontStyle:  'normal',
        color:      '#222222',
        fontFamily: FONT,
      })}>
        Presented to
      </div>

      {/* ── Student name (FC) ────────────────────────────── */}
      <div style={{
        ...FC(L.name_y, {
          textAlign:     L.name_text_align     || 'center',
          fontSize:      L.name_font_size,
          fontWeight:    L.name_font_weight    || '700',
          color:         L.name_font_color,
          textTransform: L.name_text_transform || 'uppercase',
          letterSpacing: L.name_letter_spacing || '0.06em',
          fontFamily:    FONT,
        }),
        ...hl('name'),
      }}>
        {studentName}
      </div>

      {/* ── "for successfully completing the" (FC) ────────── */}
      <div style={FC(completingY, {
        textAlign:  'center',
        fontSize:   30,
        fontWeight: 400,
        fontStyle:  'normal',
        color:      '#7a7a7a',
        fontFamily: FONT,
      })}>
        for successfully completing the
      </div>

      {/* ── Course name (FC) ─────────────────────────────── */}
      <div style={{
        ...FC(L.course_y, {
          textAlign:  L.course_text_align  || 'center',
          fontSize:   L.course_font_size,
          fontWeight: L.course_font_weight || '600',
          color:      L.course_font_color,
          fontFamily: FONT,
        }),
        ...hl('course'),
      }}>
        {courseName}
      </div>

      {/* ── Description paragraph (FC, wrapping) ─────────── */}
      <div style={FC(descY, {
        textAlign:  'center',
        fontSize:   29,
        fontWeight: 400,
        color:      '#7a7a7a',
        lineHeight: 1.7,
        padding:    '0 200px',
        fontFamily: FONT,
        whiteSpace: 'normal',
      })}>
        program at <strong style={{ color:'#2f6edb', fontWeight:700 }}>CloudSpaceDesign</strong> &amp; demonstrating practical<br/>
        experience by developing real-time full-stack applications.
      </div>

      {/* ── Signature (FA image) ──────────────────────────── */}
      {sigSrc && (
        <img src={sigSrc} alt="signature" style={{
          ...FA(L.signature_x, L.signature_y),
          width: L.signature_width, height: L.signature_height,
          objectFit: 'contain',
          ...hl('signature'),
        }}/>
      )}

      {/* ── Instructor name (FA) ─────────────────────────── */}
      <div style={{
        ...FA(L.instructor_x, L.instructor_y, {
          fontSize:   L.instructor_font_size,
          fontWeight: L.instructor_font_weight || '700',
          color:      L.instructor_font_color,
          fontFamily: FONT,
        }),
        ...hl('instructor'),
      }}>
        {instructorName}
      </div>

      {/* ── Instructor role (FA) ─────────────────────────── */}
      <div style={{
        ...FA(L.role_x, L.role_y, {
          fontSize:   L.role_font_size,
          fontWeight: 400,
          color:      L.role_font_color,
          fontFamily: FONT,
        }),
        ...hl('role'),
      }}>
        {role}
      </div>

      {/* ── Issued on date (FA) ──────────────────────────── */}
      <div style={{
        ...FA(L.date_x, L.date_y, {
          fontSize:   L.date_font_size,
          fontWeight: 500,
          color:      L.date_font_color,
          fontFamily: FONT,
        }),
        ...hl('date'),
      }}>
        Issued on : {fmtDate}
      </div>

      {/* ── Certificate ID (FA) ──────────────────────────── */}
      <div style={{
        ...FA(L.cert_id_x, L.cert_id_y, {
          fontSize:   L.cert_id_font_size,
          fontWeight: 500,
          color:      L.cert_id_font_color,
          fontFamily: FONT,
        }),
        ...hl('certId'),
      }}>
        Certificate ID : {certId || 'CSD-20260010001'}
      </div>

    </div>
  );
};

export default CertPreview;
export { DEFAULT_LAYOUT, CERT_TYPE_TITLES, INSTRUCTOR_ROLES };