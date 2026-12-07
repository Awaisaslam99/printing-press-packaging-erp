CREATE TABLE IF NOT EXISTS db_optimization_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    operation TEXT NOT NULL,
    include_analyze BOOLEAN NOT NULL DEFAULT 0,
    size_before_bytes INTEGER,
    size_after_bytes INTEGER,
    initiated_by_user_id INTEGER,
    initiated_by_user_email TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    success BOOLEAN,
    error_message TEXT,
    details TEXT
);

CREATE INDEX IF NOT EXISTS idx_db_optimization_logs_started_at ON db_optimization_logs(started_at);
CREATE INDEX IF NOT EXISTS idx_db_optimization_logs_success ON db_optimization_logs(success);
