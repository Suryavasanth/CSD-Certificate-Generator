-- ============================================================
-- Cloud Space Designs — Certificate Generator
-- Complete Database Schema + Seed Data
-- Run: mysql -u root -p < database.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS cloudspace_certdb
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cloudspace_certdb;

-- ── USERS ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(150)         NOT NULL,
  email       VARCHAR(150)         NOT NULL UNIQUE,
  password    VARCHAR(255)         NOT NULL,
  role        ENUM('admin','user') DEFAULT 'admin',
  is_active   TINYINT(1)           DEFAULT 1,
  last_login  DATETIME             NULL,
  created_at  DATETIME             DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME             DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── TEMPLATES ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS templates (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  template_name    VARCHAR(150)     NOT NULL,
  template_type    ENUM('completion','internship','achievement') DEFAULT 'completion',
  background_image VARCHAR(255)     NULL,
  logo_image       VARCHAR(255)     NULL,
  signature_image  VARCHAR(255)     NULL,
  is_active        TINYINT(1)       DEFAULT 1,
  usage_count      INT              DEFAULT 0,
  created_by       INT              NULL,
  created_at       DATETIME         DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME         DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ── CERTIFICATES ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS certificates (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id   VARCHAR(25)      NOT NULL UNIQUE,
  student_name     VARCHAR(150)     NOT NULL,
  course_name      VARCHAR(255)     NOT NULL,
  completion_date  DATE             NOT NULL,
  certificate_type ENUM('completion','internship','achievement') DEFAULT 'completion',
  email            VARCHAR(150)     NOT NULL,
  instructor_name  VARCHAR(150)     NULL,
  template_id      INT              NULL,
  pdf_path         VARCHAR(255)     NULL,
  pdf_url          VARCHAR(500)     NULL,
  image_path       VARCHAR(255)     NULL,
  image_url        VARCHAR(500)     NULL,
  verification_url VARCHAR(500)     NULL,
  status           ENUM('generated','sent','failed') DEFAULT 'generated',
  generated_by     INT              NULL,
  created_at       DATETIME         DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME         DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id)   REFERENCES templates(id)  ON DELETE SET NULL,
  FOREIGN KEY (generated_by)  REFERENCES users(id)      ON DELETE SET NULL
);

-- ── EMAIL LOGS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_logs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id  INT              NULL,
  recipient_name  VARCHAR(150)     NULL,
  email           VARCHAR(150)     NOT NULL,
  subject         VARCHAR(255)     NULL,
  status          ENUM('sent','failed','bounced','opened') DEFAULT 'sent',
  error_message   TEXT             NULL,
  message_id      VARCHAR(255)     NULL,
  sent_at         DATETIME         DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE SET NULL
);

-- ── TEMPLATE LAYOUTS (pixel-perfect coordinates per template) ─
CREATE TABLE IF NOT EXISTS template_layouts (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  template_id           INT          NOT NULL UNIQUE,
  -- Canvas dimensions (default 1600x1131 to match A4 landscape @141.7dpi)
  canvas_width          INT          DEFAULT 1600,
  canvas_height         INT          DEFAULT 1131,
  -- Student name position & style
  name_x                INT          DEFAULT 800,
  name_y                INT          DEFAULT 435,
  name_font_size        INT          DEFAULT 72,
  name_font_color       VARCHAR(20)  DEFAULT '#1a7fd4',
  name_font_weight      VARCHAR(20)  DEFAULT 'bold',
  name_font_family      VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  name_text_align       VARCHAR(20)  DEFAULT 'center',
  name_text_transform   VARCHAR(20)  DEFAULT 'uppercase',
  name_letter_spacing   VARCHAR(20)  DEFAULT '0.08em',
  -- Course name position & style
  course_x              INT          DEFAULT 800,
  course_y              INT          DEFAULT 618,
  course_font_size      INT          DEFAULT 40,
  course_font_color     VARCHAR(20)  DEFAULT '#1a1a2e',
  course_font_weight    VARCHAR(20)  DEFAULT 'bold',
  course_font_family    VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  course_text_align     VARCHAR(20)  DEFAULT 'center',
  -- Certificate type title
  type_x                INT          DEFAULT 800,
  type_y                INT          DEFAULT 228,
  type_font_size        INT          DEFAULT 56,
  type_font_color       VARCHAR(20)  DEFAULT '#1a1a2e',
  type_font_weight      VARCHAR(20)  DEFAULT 'bold',
  type_font_family      VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  type_text_align       VARCHAR(20)  DEFAULT 'center',
  -- Issued date position
  date_x                INT          DEFAULT 120,
  date_y                INT          DEFAULT 870,
  date_font_size        INT          DEFAULT 20,
  date_font_color       VARCHAR(20)  DEFAULT '#555555',
  date_font_family      VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  -- Certificate ID position
  cert_id_x             INT          DEFAULT 120,
  cert_id_y             INT          DEFAULT 900,
  cert_id_font_size     INT          DEFAULT 20,
  cert_id_font_color    VARCHAR(20)  DEFAULT '#555555',
  cert_id_font_family   VARCHAR(100) DEFAULT 'Montserrat, sans-serif',
  -- Logo position & size
  logo_x                INT          DEFAULT 740,
  logo_y                INT          DEFAULT 52,
  logo_width            INT          DEFAULT 120,
  logo_height           INT          DEFAULT 80,
  -- Signature position & size
  signature_x           INT          DEFAULT 1100,
  signature_y           INT          DEFAULT 790,
  signature_width       INT          DEFAULT 160,
  signature_height      INT          DEFAULT 70,
  -- Instructor name position
  instructor_x          INT          DEFAULT 1130,
  instructor_y          INT          DEFAULT 878,
  instructor_font_size  INT          DEFAULT 22,
  instructor_font_color VARCHAR(20)  DEFAULT '#1a1a2e',
  instructor_font_weight VARCHAR(20) DEFAULT 'bold',
  -- Instructor role/title
  role_x                INT          DEFAULT 1130,
  role_y                INT          DEFAULT 907,
  role_font_size        INT          DEFAULT 18,
  role_font_color       VARCHAR(20)  DEFAULT '#666666',
  created_at            DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE CASCADE
);

-- ── CERTIFICATE LAYOUTS (snapshot of layout at generation time) ─
-- Ensures old certificates render correctly even if template layout changes
CREATE TABLE IF NOT EXISTS certificate_layouts (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id        INT          NOT NULL UNIQUE,
  canvas_width          INT          DEFAULT 1600,
  canvas_height         INT          DEFAULT 1131,
  name_x                INT,  name_y INT,
  name_font_size        INT,  name_font_color VARCHAR(20),
  name_font_weight      VARCHAR(20), name_font_family VARCHAR(100),
  name_text_transform   VARCHAR(20), name_letter_spacing VARCHAR(20),
  course_x              INT,  course_y INT,
  course_font_size      INT,  course_font_color VARCHAR(20),
  course_font_weight    VARCHAR(20), course_font_family VARCHAR(100),
  type_x                INT,  type_y INT,
  type_font_size        INT,  type_font_color VARCHAR(20),
  type_font_weight      VARCHAR(20),
  date_x                INT,  date_y INT,
  date_font_size        INT,  date_font_color VARCHAR(20),
  cert_id_x             INT,  cert_id_y INT,
  cert_id_font_size     INT,  cert_id_font_color VARCHAR(20),
  logo_x                INT,  logo_y INT,
  logo_width            INT,  logo_height INT,
  signature_x           INT,  signature_y INT,
  signature_width       INT,  signature_height INT,
  instructor_x          INT,  instructor_y INT,
  instructor_font_size  INT,  instructor_font_color VARCHAR(20),
  instructor_font_weight VARCHAR(20),
  role_x                INT,  role_y INT,
  role_font_size        INT,  role_font_color VARCHAR(20),
  created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE CASCADE
);

-- ── SEED: Admin user (password = Admin@1234) ─────────────────
-- Hash generated with bcrypt rounds=12
INSERT IGNORE INTO users (name, email, password, role, is_active) VALUES (
  'Admin User',
  'admin@cloudspacedesigns.com',
  '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'admin',
  1
);

-- NOTE: If the above hash does not work, generate a fresh one by running
-- this in your backend folder:
--   node -e "const b=require('bcryptjs');b.hash('Admin@1234',12).then(h=>console.log(h));"
-- Then DELETE FROM users WHERE email='admin@cloudspacedesigns.com';
-- and INSERT with the new hash.

-- ── SEED: Sample templates ───────────────────────────────────
INSERT IGNORE INTO templates (id, template_name, template_type, is_active, usage_count) VALUES
(1, 'Professional Course Alpha',  'completion',  1, 142),
(2, 'Modern Internship 2024',     'internship',  1, 87),
(3, 'Academic Achievement Gold',  'achievement', 1, 54),
(4, 'Corporate Training Award',   'completion',  1, 23);

-- ── SEED: Default template layouts (matching CloudSpaceDesign certificate) ─
INSERT IGNORE INTO template_layouts (template_id) VALUES (1),(2),(3),(4);

-- ── SEED: Sample certificates ────────────────────────────────
INSERT IGNORE INTO certificates
  (certificate_id, student_name, course_name, completion_date, certificate_type, email, instructor_name, template_id, status)
VALUES
  ('CSD-2026-0001','John Doe',    'Advanced React Workshop',     '2026-01-15','completion','john@example.com',  'Sarah Jenkins', 1, 'sent'),
  ('CSD-2026-0002','Sarah Adams', 'UI/UX Design Masterclass',    '2026-01-20','completion','sarah@example.com', 'Mark Chen',     1, 'generated'),
  ('CSD-2026-0003','Mike Knight', 'Full Stack Certification',    '2026-01-22','internship','mike@example.com',  'Lisa Wong',     2, 'sent'),
  ('CSD-2026-0004','Priya Shah',  'Cloud Architecture Bootcamp', '2026-02-01','completion','priya@example.com', 'James Park',    1, 'sent'),
  ('CSD-2026-0005','Liam Chen',   'Data Science Foundations',   '2026-02-10','internship','liam@example.com',  'Sarah Jenkins', 2, 'generated');

-- ── SEED: Sample email logs ──────────────────────────────────
INSERT IGNORE INTO email_logs
  (certificate_id, recipient_name, email, subject, status)
VALUES
  (1, 'John Doe',    'john@example.com',  'Your Course Completion Certificate — Cloud Space Designs', 'sent'),
  (3, 'Mike Knight', 'mike@example.com',  'Your Internship Certificate — Cloud Space Designs',        'opened'),
  (4, 'Priya Shah',  'priya@example.com', 'Your Course Completion Certificate — Cloud Space Designs', 'failed');

-- ── VERIFY ───────────────────────────────────────────────────
SELECT * FROM users
