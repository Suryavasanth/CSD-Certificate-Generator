-- ============================================================
-- Migration: Add template_layouts and certificate_layouts tables
-- Run ONLY if upgrading from a previous version.
-- Fresh installs: use database.sql instead.
-- ============================================================

USE cloudspace_certdb;

-- Add image_path and image_url to certificates if not present
ALTER TABLE certificates
  ADD COLUMN IF NOT EXISTS image_path VARCHAR(255) NULL AFTER pdf_url,
  ADD COLUMN IF NOT EXISTS image_url  VARCHAR(500) NULL AFTER image_path;

-- ── Template layouts table ─────────────────────────────────
CREATE TABLE IF NOT EXISTS template_layouts (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  template_id           INT          NOT NULL UNIQUE,
  canvas_width          INT          DEFAULT 1600,
  canvas_height         INT          DEFAULT 1131,
  name_x                INT          DEFAULT 800,
  name_y                INT          DEFAULT 400,
  name_font_size        INT          DEFAULT 72,
  name_font_color       VARCHAR(20)  DEFAULT '#1a7fd4',
  name_font_weight      VARCHAR(20)  DEFAULT '800',
  name_font_family      VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  name_text_align       VARCHAR(20)  DEFAULT 'center',
  name_text_transform   VARCHAR(20)  DEFAULT 'uppercase',
  name_letter_spacing   VARCHAR(20)  DEFAULT '0.06em',
  course_x              INT          DEFAULT 800,
  course_y              INT          DEFAULT 588,
  course_font_size      INT          DEFAULT 40,
  course_font_color     VARCHAR(20)  DEFAULT '#1a1a2e',
  course_font_weight    VARCHAR(20)  DEFAULT '700',
  course_font_family    VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  course_text_align     VARCHAR(20)  DEFAULT 'center',
  type_x                INT          DEFAULT 800,
  type_y                INT          DEFAULT 228,
  type_font_size        INT          DEFAULT 56,
  type_font_color       VARCHAR(20)  DEFAULT '#1a1a2e',
  type_font_weight      VARCHAR(20)  DEFAULT 'bold',
  type_font_family      VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  type_text_align       VARCHAR(20)  DEFAULT 'center',
  date_x                INT          DEFAULT 120,
  date_y                INT          DEFAULT 868,
  date_font_size        INT          DEFAULT 20,
  date_font_color       VARCHAR(20)  DEFAULT '#555555',
  cert_id_x             INT          DEFAULT 120,
  cert_id_y             INT          DEFAULT 900,
  cert_id_font_size     INT          DEFAULT 20,
  cert_id_font_color    VARCHAR(20)  DEFAULT '#555555',
  logo_x                INT          DEFAULT 736,
  logo_y                INT          DEFAULT 52,
  logo_width            INT          DEFAULT 128,
  logo_height           INT          DEFAULT 84,
  signature_x           INT          DEFAULT 1090,
  signature_y           INT          DEFAULT 788,
  signature_width       INT          DEFAULT 170,
  signature_height      INT          DEFAULT 75,
  instructor_x          INT          DEFAULT 1120,
  instructor_y          INT          DEFAULT 878,
  instructor_font_size  INT          DEFAULT 22,
  instructor_font_color VARCHAR(20)  DEFAULT '#1a1a2e',
  instructor_font_weight VARCHAR(20) DEFAULT '700',
  role_x                INT          DEFAULT 1120,
  role_y                INT          DEFAULT 908,
  role_font_size        INT          DEFAULT 18,
  role_font_color       VARCHAR(20)  DEFAULT '#666666',
  created_at            DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE CASCADE
);

-- ── Certificate layouts snapshot table ────────────────────
CREATE TABLE IF NOT EXISTS certificate_layouts (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id        INT          NOT NULL UNIQUE,
  canvas_width          INT,  canvas_height INT,
  name_x INT, name_y INT, name_font_size INT, name_font_color VARCHAR(20),
  name_font_weight VARCHAR(20), name_font_family VARCHAR(100),
  name_text_transform VARCHAR(20), name_letter_spacing VARCHAR(20),
  course_x INT, course_y INT, course_font_size INT, course_font_color VARCHAR(20),
  course_font_weight VARCHAR(20), course_font_family VARCHAR(100),
  type_x INT, type_y INT, type_font_size INT, type_font_color VARCHAR(20), type_font_weight VARCHAR(20),
  date_x INT, date_y INT, date_font_size INT, date_font_color VARCHAR(20),
  cert_id_x INT, cert_id_y INT, cert_id_font_size INT, cert_id_font_color VARCHAR(20),
  logo_x INT, logo_y INT, logo_width INT, logo_height INT,
  signature_x INT, signature_y INT, signature_width INT, signature_height INT,
  instructor_x INT, instructor_y INT, instructor_font_size INT, instructor_font_color VARCHAR(20), instructor_font_weight VARCHAR(20),
  role_x INT, role_y INT, role_font_size INT, role_font_color VARCHAR(20),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE CASCADE
);

-- Seed default layouts for existing templates
INSERT IGNORE INTO template_layouts (template_id)
SELECT id FROM templates WHERE id NOT IN (SELECT template_id FROM template_layouts);

SELECT 'Migration complete' AS status;
