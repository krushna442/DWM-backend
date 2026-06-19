-- ============================================================
-- Migration: Create attendance table
-- Run this once in your MySQL database: daily_report_db
-- ============================================================

CREATE TABLE IF NOT EXISTS `attendance` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `attendance_date`  DATE NOT NULL,
  `type`             ENUM('working', 'holiday') NOT NULL DEFAULT 'working',
  `holiday_name`     VARCHAR(200) NULL COMMENT 'Filled only when type=holiday',
  `records`          JSON NULL COMMENT 'Array of {emp_code, name, status: P|A|H}',
  `created_at`       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_attendance_date` (`attendance_date`),
  INDEX `idx_att_date` (`attendance_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verify
SELECT 'attendance table created successfully' AS status;
