-- Item 29/28: jobs previously showed every active master Operation as
-- "pending" regardless of relevance, and nothing gated job completion.
-- This table records which operations were explicitly assigned to a given
-- job (at creation or edit time), so "pending operations" and the
-- "can this job be marked done" check are both scoped to just that job's
-- own required work, not the entire master list.
CREATE TABLE IF NOT EXISTS job_required_operations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    operation_id INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE CASCADE,
    UNIQUE (job_id, operation_id)
);

CREATE INDEX IF NOT EXISTS idx_job_required_operations_job ON job_required_operations(job_id);
