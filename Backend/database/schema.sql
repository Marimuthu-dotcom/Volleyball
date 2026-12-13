-- Location-Based Volleyball Attendance and Monitoring System
-- MySQL Database Schema (Pure SQL)

CREATE DATABASE IF NOT EXISTS volleyball_attendance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE volleyball_attendance;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(30) DEFAULT NULL,
  position VARCHAR(60) DEFAULT 'All-Rounder',
  jersey_number INT DEFAULT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  is_player TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('ACTIVE', 'DEACTIVATED', 'REMOVED') NOT NULL DEFAULT 'ACTIVE',
  invited_by INT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_status (status),
  INDEX idx_users_roles (is_admin, is_player)
);

CREATE TABLE IF NOT EXISTS player_invitations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(160) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  position VARCHAR(60) DEFAULT 'All-Rounder',
  token VARCHAR(128) NOT NULL UNIQUE,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  invited_by INT DEFAULT NULL,
  status ENUM('PENDING', 'ACCEPTED', 'REVOKED') NOT NULL DEFAULT 'PENDING',
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_invite_email (email),
  INDEX idx_invite_token (token)
);

CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(128) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ground_configs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ground_name VARCHAR(160) NOT NULL,
  address VARCHAR(255) DEFAULT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  permitted_radius_meters INT NOT NULL DEFAULT 50,
  max_accuracy_meters INT NOT NULL DEFAULT 100,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_by INT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ground_active (is_active)
);

CREATE TABLE IF NOT EXISTS system_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  daily_expiry_time VARCHAR(5) NOT NULL DEFAULT '21:00',
  expiry_policy ENUM('APPLY_IMMEDIATELY', 'FUTURE_SESSIONS_ONLY') NOT NULL DEFAULT 'APPLY_IMMEDIATELY',
  reminder_minutes_before INT NOT NULL DEFAULT 15,
  reminders_enabled TINYINT(1) NOT NULL DEFAULT 1,
  notifications_enabled TINYINT(1) NOT NULL DEFAULT 1,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  updated_by INT DEFAULT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  business_date DATE NOT NULL,
  session_number INT NOT NULL DEFAULT 1,
  arrival_time DATETIME NOT NULL,
  actual_departure_time DATETIME DEFAULT NULL,
  system_closure_time DATETIME DEFAULT NULL,
  status ENUM('PRESENT', 'COMPLETED', 'AUTO_EXPIRED') NOT NULL DEFAULT 'PRESENT',
  closure_reason ENUM('MANUAL_DEPARTURE', 'AUTO_EXPIRED', 'ADMIN_CORRECTION') DEFAULT NULL,
  duration_minutes INT DEFAULT NULL,
  arrival_lat DECIMAL(10, 7) NOT NULL,
  arrival_lng DECIMAL(10, 7) NOT NULL,
  arrival_accuracy_meters DECIMAL(8, 2) DEFAULT NULL,
  arrival_distance_meters DECIMAL(8, 2) DEFAULT NULL,
  ground_config_id INT DEFAULT NULL,
  ground_name_snapshot VARCHAR(160) DEFAULT NULL,
  ground_lat_snapshot DECIMAL(10, 7) DEFAULT NULL,
  ground_lng_snapshot DECIMAL(10, 7) DEFAULT NULL,
  ground_radius_snapshot INT DEFAULT NULL,
  reminder_sent TINYINT(1) NOT NULL DEFAULT 0,
  is_corrected TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_attendance_user_date (user_id, business_date),
  INDEX idx_attendance_status (status),
  INDEX idx_attendance_date (business_date)
);

CREATE TABLE IF NOT EXISTS attendance_corrections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  corrected_by INT NOT NULL,
  previous_status VARCHAR(32) NOT NULL,
  new_status VARCHAR(32) NOT NULL,
  previous_departure_time DATETIME DEFAULT NULL,
  new_departure_time DATETIME DEFAULT NULL,
  reason TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES attendance_sessions(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  type VARCHAR(48) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  metadata_json JSON DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_user_read (user_id, is_read)
);

CREATE TABLE IF NOT EXISTS announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  category ENUM('SESSION', 'CANCELLATION', 'GROUND_CHANGE', 'TOURNAMENT', 'GENERAL') NOT NULL DEFAULT 'GENERAL',
  scheduled_for VARCHAR(120) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by INT DEFAULT NULL,
  updated_by INT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT DEFAULT NULL,
  actor_name VARCHAR(120) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) DEFAULT NULL,
  previous_value_json JSON DEFAULT NULL,
  new_value_json JSON DEFAULT NULL,
  reason TEXT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_created (created_at)
);
