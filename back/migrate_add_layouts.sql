-- ──────────────────────────────────────────────────────────────────
-- migrate_remove_techline.sql
-- Removes tech_line and ai_tools_text columns from layout tables
-- since those rows have been removed from the certificate design.
-- Run: mysql --default-character-set=utf8mb4 -u root -p cloudspace_certdb < migrate_remove_techline.sql
-- ──────────────────────────────────────────────────────────────────

USE cloudspace_certdb;

-- Update desc_y to new position (was 760, now 650 — fills space left by removed rows)
UPDATE template_layouts SET
  desc_y = 650
WHERE desc_y = 760 OR desc_y IS NULL;

-- Remove tech_line and ai_tools columns from template_layouts
ALTER TABLE template_layouts
  DROP COLUMN IF EXISTS tech_line,
  DROP COLUMN IF EXISTS tech_line_y,
  DROP COLUMN IF EXISTS ai_tools_text,
  DROP COLUMN IF EXISTS ai_badge_y;

-- Remove from certificate_layouts snapshot table too
ALTER TABLE certificate_layouts
  DROP COLUMN IF EXISTS tech_line,
  DROP COLUMN IF EXISTS tech_line_y,
  DROP COLUMN IF EXISTS ai_tools_text,
  DROP COLUMN IF EXISTS ai_badge_y;

SELECT 'Migration complete: tech_line and ai_tools_text columns removed, desc_y updated to 650.' AS status;