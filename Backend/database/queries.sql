-- Reusable Parameterized SQL Queries Reference
-- Executed by Backend controllers via mysql2/promise

-- 1. Find user by email
-- SELECT * FROM users WHERE email = ? LIMIT 1;

-- 2. Find active attendance session for player
-- SELECT * FROM attendance_sessions WHERE user_id = ? AND status = 'PRESENT' LIMIT 1;

-- 3. Count sessions for player on business_date
-- SELECT COUNT(*) AS session_count FROM attendance_sessions WHERE user_id = ? AND business_date = ?;

-- 4. Insert new verified arrival session
-- INSERT INTO attendance_sessions (user_id, business_date, session_number, arrival_time, status, arrival_lat, arrival_lng, arrival_accuracy_meters, arrival_distance_meters, ground_config_id, ground_name_snapshot, ground_lat_snapshot, ground_lng_snapshot, ground_radius_snapshot) VALUES (?, ?, ?, ?, 'PRESENT', ?, ?, ?, ?, ?, ?, ?, ?, ?);

-- 5. Close active session manually
-- UPDATE attendance_sessions SET actual_departure_time = ?, status = 'COMPLETED', closure_reason = 'MANUAL_DEPARTURE', duration_minutes = ? WHERE id = ? AND status = 'PRESENT';

-- 6. Auto-expire active session (actual_departure_time remains NULL)
-- UPDATE attendance_sessions SET actual_departure_time = NULL, system_closure_time = ?, status = 'AUTO_EXPIRED', closure_reason = 'AUTO_EXPIRED' WHERE id = ? AND status = 'PRESENT';

-- 7. Active ground configuration
-- SELECT * FROM ground_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1;
