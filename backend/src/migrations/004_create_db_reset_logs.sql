CREATE TABLE IF NOT EXISTS db_reset_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mode VARCHAR(20) NOT NULL,
    initiated_by_user_id INTEGER,
    initiated_by_user_email VARCHAR(255),
    ip_address VARCHAR(45),
    user_agent TEXT,
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    success BOOLEAN,
    error_message TEXT,
    details TEXT
);

CREATE INDEX IF NOT EXISTS idx_db_reset_logs_started_at ON db_reset_logs(started_at);
CREATE INDEX IF NOT EXISTS idx_db_reset_logs_initiated_by_user_id ON db_reset_logs(initiated_by_user_id);
CREATE INDEX IF NOT EXISTS idx_db_reset_logs_success ON db_reset_logs(success);
