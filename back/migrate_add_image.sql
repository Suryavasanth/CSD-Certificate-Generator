-- ============================================================
-- Migration: Add image_path + image_url to certificates table
-- Run this ONLY if you already have the database set up.
-- If you're doing a fresh install, use database.sql instead.
-- ============================================================

USE cloudspace_certdb;

-- Add image_path column (stores relative path like certificates/cert_CSD-2026-0001.png)
ALTER TABLE certificates
  ADD COLUMN IF NOT EXISTS image_path VARCHAR(255) NULL AFTER pdf_url;

-- Add image_url column (stores full URL like http://localhost:5000/uploads/...)
ALTER TABLE certificates
  ADD COLUMN IF NOT EXISTS image_url VARCHAR(500) NULL AFTER image_path;

-- Verify
DESCRIBE certificates;
SELECT 'Migration complete' AS status;
