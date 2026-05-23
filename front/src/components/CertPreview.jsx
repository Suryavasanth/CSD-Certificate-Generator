// src/components/CertPreview.jsx
// ⚠️  MUST stay structurally identical to: backend/utils/certificateTemplate.html
//
// FC = full-width centered field  (left:0; right:0; text-align driven)
// FA = anchored field             (explicit left + top px)

const DEFAULT_LAYOUT = {
  canvas_width:  1600,
  canvas_height: 1131,

  // Certificate title
  type_y: 195, type_font_size: 68, type_font_color: '#000000',
  type_font_weight: '700', type_text_align: 'center',

  // Subheading
  presented_y: 295,
  subheading_text: 'This certificate is proudly presented to',

  // Student name
  name_y: 355, name_font_size: 72, name_font_color: '#2f6edb',
  name_font_weight: '700', name_text_align: 'center',
  name_text_transform: 'uppercase', name_letter_spacing: '4px',

  // "for successfully completing the"
  completing_y: 470,

  // Course name
  course_y: 528, course_font_size: 56, course_font_color: '#000000',
  course_font_weight: '700', course_text_align: 'center',

  // Description — moved up to fill space left by removed tech/AI rows
  desc_y: 650,

  // Date — bottom left
  date_x: 130, date_y: 920, date_font_size: 24, date_font_color: '#555555',

  // Cert ID — bottom left
  cert_id_x: 130, cert_id_y: 960, cert_id_font_size: 24, cert_id_font_color: '#555555',

  // Logo — top left
  logo_x: 160, logo_y: 140, logo_width: 180, logo_height: 90,

  // Signature — bottom right
  signature_x: 1240, signature_y: 860, signature_width: 200, signature_height: 80,

  // Instructor name
  instructor_x: 1240, instructor_y: 960,
  instructor_font_size: 28, instructor_font_color: '#111111', instructor_font_weight: '600',

  // Instructor role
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

// FC style — full-width centered
const FC = (top, extra = {}) => ({
  position: 'absolute', left: 0, right: 0, top,
  zIndex: 10, lineHeight: 1.25, ...extra,
});

// FA style — left-anchored
const FA = (left, top, extra = {}) => ({
  position: 'absolute', left, top,
  zIndex: 10, lineHeight: 1.25, whiteSpace: 'nowrap', ...extra,
});

const FONT = "'Poppins', 'Montserrat', Arial, sans-serif";

const CertPreview = ({
  data        = {},
  layout      = {},
  logoSrc     = null,
  sigSrc      = null,
  bgSrc       = null,
  showGrid    = false,
  activeField = null,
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
  const subheading = L.subheading_text || 'This certificate is proudly presented to';

  const fmtDate = completionDate
    ? new Date(completionDate + 'T00:00:00').toLocaleDateString('en-US', { year:'numeric', month:'long' })
    : 'December 2025';

  const hl = key => activeField === key
    ? { outline:'2px dashed #f59e0b', background:'rgba(245,158,11,.07)', borderRadius:2 }
    : {};


  return (
    <div style={{
      position:'relative', width:W, height:H, overflow:'hidden',
      background: bgSrc ? 'transparent' : '#f0f4f8',
      fontFamily: FONT, WebkitFontSmoothing:'antialiased', flexShrink:0,
    }}>

      {/* Background */}
      {bgSrc && (
        <img src={bgSrc} alt="" style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',zIndex:0 }}/>
      )}

      {/* Grid overlay (editor only) */}
      {showGrid && (
        <div style={{
          position:'absolute',inset:0,zIndex:1,pointerEvents:'none',
          backgroundImage:'linear-gradient(rgba(13,189,201,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(13,189,201,.07) 1px,transparent 1px)',
          backgroundSize:'50px 50px',
        }}/>
      )}

      {/* ── Logo (FA, top left) ─────────────────────────── */}
      {logoSrc && (
        <img src={logoSrc} alt="logo" style={{
          ...FA(L.logo_x, L.logo_y),
          width:L.logo_width, height:L.logo_height, objectFit:'contain', ...hl('logo'),
        }}/>
      )}

      {/* ── Certificate title (FC) ───────────────────────── */}
      {/* <div style={{ ...FC(L.type_y, {
        textAlign: L.type_text_align || 'center',
        fontSize: L.type_font_size, fontWeight: L.type_font_weight || '700',
        color: L.type_font_color, fontFamily: FONT,
      }), ...hl('type') }}>
        {typeTitle}
      </div> */}

      {/* ── Subheading (FC) ──────────────────────────────── */}
      <div style={FC(L.presented_y, {
        textAlign:'center', fontSize:30, fontWeight:400, color:'#333333', fontFamily:FONT,
      })}>
        {subheading}
      </div>

      {/* ── Student name (FC) ────────────────────────────── */}
      <div style={{ ...FC(L.name_y, {
        textAlign: L.name_text_align || 'center',
        fontSize: L.name_font_size, fontWeight: L.name_font_weight || '700',
        color: L.name_font_color,
        textTransform: L.name_text_transform || 'uppercase',
        letterSpacing: L.name_letter_spacing || '4px',
        fontFamily: FONT,
      }), ...hl('name') }}>
        {studentName}
      </div>

      {/* ── "for successfully completing the" (FC) ────────── */}
      <div style={FC(L.completing_y, {
        textAlign:'center', fontSize:28, fontWeight:400, color:'#555555', fontFamily:FONT,
      })}>
        for successfully completing the
      </div>

      {/* ── Course name (FC) ─────────────────────────────── */}
      {/* <div style={{ ...FC(L.course_y, {
        textAlign: L.course_text_align || 'center',
        fontSize: L.course_font_size, fontWeight: L.course_font_weight || '700',
        color: L.course_font_color, fontFamily: FONT,
      }), ...hl('course') }}>
        {courseName}
      </div> */}

      {/* ── Description (FC, wrapping) ───────────────────── */}
      <div style={FC(L.desc_y, {
        textAlign:'center', fontSize:26, fontWeight:400, color:'#5a5a5a',marginTop:160,
        lineHeight:1.65, padding:'0 180px', fontFamily:FONT, whiteSpace:'normal',
      })}>
        program at <strong style={{ color:'#2f6edb', fontWeight:700 }}>CloudSpaceDesign</strong> &amp; demonstrating practical experience<br/>
        by developing real-time AI-powered full-stack applications.
      </div>

      {/* ── Signature (FA) ───────────────────────────────── */}
      {sigSrc && (
        <img src={sigSrc} alt="signature" style={{
          ...FA(L.signature_x, L.signature_y),
          width:L.signature_width, height:L.signature_height, objectFit:'contain', ...hl('signature'),
        }}/>
      )}

      {/* ── Instructor name (FA) ─────────────────────────── */}
      <div style={{ ...FA(L.instructor_x, L.instructor_y, {
        fontSize:L.instructor_font_size, fontWeight:L.instructor_font_weight || '600',
        color:L.instructor_font_color, fontFamily:FONT,
      }), ...hl('instructor') }}>
        {instructorName}
      </div>

      {/* ── Instructor role (FA) ─────────────────────────── */}
      <div style={{ ...FA(L.role_x, L.role_y, {
        fontSize:L.role_font_size, fontWeight:400,
        color:L.role_font_color, fontFamily:FONT,
      }), ...hl('role') }}>
        {role}
      </div>

      {/* ── Issued on date (FA) ──────────────────────────── */}
      <div style={{ ...FA(L.date_x, L.date_y, {
        fontSize:L.date_font_size, fontWeight:500,
        color:L.date_font_color, fontFamily:FONT,marginTop:50
      }), ...hl('date') }}>
        Issued on : {fmtDate}
      </div>

      {/* ── Certificate ID (FA) ──────────────────────────── */}
      <div style={{ ...FA(L.cert_id_x, L.cert_id_y, {
        fontSize:L.cert_id_font_size, fontWeight:500,
        color:L.cert_id_font_color, fontFamily:FONT,marginTop:50
      }), ...hl('certId') }}>
        Certificate ID : {certId || 'CSD20260010001'}
      </div>

    </div>
  );
};

export default CertPreview;
export { DEFAULT_LAYOUT, CERT_TYPE_TITLES, INSTRUCTOR_ROLES };