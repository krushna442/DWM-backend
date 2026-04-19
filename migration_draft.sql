-- ============================================================
-- Migration: Create daily_report_draft table
-- Run this once in your MySQL database: daily_report_db
-- ============================================================

CREATE TABLE IF NOT EXISTS `daily_report_draft` (
  `id`           INT AUTO_INCREMENT PRIMARY KEY,
  `session_id`   VARCHAR(64) NOT NULL UNIQUE COMMENT 'Browser-generated UUID stored in localStorage',
  `report_date`  DATE NOT NULL,
  `data`         LONGTEXT NOT NULL COMMENT 'Full DailyEntry JSON from frontend',
  `updated_at`   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_session (`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verify
SELECT 'daily_report_draft table created successfully' AS status;
