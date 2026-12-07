CREATE TABLE IF NOT EXISTS db_backups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    checksum_sha256 TEXT,
    status TEXT NOT NULL DEFAULT 'available',
    notes TEXT,
    created_by_user_id INTEGER,
    created_by_user_email TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_db_backups_created_at ON db_backups(created_at);
CREATE INDEX IF NOT EXISTS idx_db_backups_kind ON db_backups(kind);

CREATE TABLE IF NOT EXISTS db_backup_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    enabled BOOLEAN NOT NULL DEFAULT 0,
    frequency TEXT NOT NULL DEFAULT 'daily',
    hour INTEGER NOT NULL DEFAULT 2,
    minute INTEGER NOT NULL DEFAULT 0,
    day_of_week INTEGER NOT NULL DEFAULT 0,
    retention_count INTEGER NOT NULL DEFAULT 30,
    last_run_at DATETIME,
    next_run_at DATETIME,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO db_backup_settings (id, enabled) VALUES (1, 0);

CREATE TABLE IF NOT EXISTS db_restore_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    backup_id INTEGER,
    source_filename TEXT,
    initiated_by_user_id INTEGER,
    initiated_by_user_email TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    success BOOLEAN,
    error_message TEXT,
    details TEXT,
    FOREIGN KEY (backup_id) REFERENCES db_backups(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_db_restore_logs_started_at ON db_restore_logs(started_at);
CREATE INDEX IF NOT EXISTS idx_db_restore_logs_success ON db_restore_logs(success);
