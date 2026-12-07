-- ============================================================================
-- Phase B: Jobs & Production Tracking (BRD Sections 1 & 2)
--
-- A "job" is the production work order - distinct from an "invoice" (the
-- billing document). A job is created when production starts; it can
-- optionally be linked to the invoice that bills it once it's ready, via
-- jobs.invoice_id. Every operation a job passes through (printing,
-- lamination, die cutting, etc. - the master list from migration 010) gets
-- its own row in job_operations, which is the job's production history.
-- ============================================================================

CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL,
    description TEXT,
    invoice_id INTEGER,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    job_date DATE NOT NULL DEFAULT (DATE('now')),
    due_date DATE,
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_job_status CHECK (status IN ('pending', 'in_progress', 'done', 'on_hold', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_jobs_number ON jobs(job_number);
CREATE INDEX IF NOT EXISTS idx_jobs_customer ON jobs(customer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_invoice ON jobs(invoice_id);

CREATE TABLE IF NOT EXISTS job_operations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    operation_id INTEGER NOT NULL,
    operator_id INTEGER,
    machine_id INTEGER,
    die_id INTEGER,
    operation_date DATE NOT NULL DEFAULT (DATE('now')),
    quantity_processed DECIMAL(12, 2) NOT NULL DEFAULT 0,
    rejected_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0,
    wastage_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE RESTRICT,
    FOREIGN KEY (operator_id) REFERENCES operators(id) ON DELETE SET NULL,
    FOREIGN KEY (machine_id) REFERENCES machines(id) ON DELETE SET NULL,
    FOREIGN KEY (die_id) REFERENCES dies(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_job_op_status CHECK (status IN ('pending', 'in_progress', 'done', 'on_hold')),
    CONSTRAINT chk_job_op_qty CHECK (quantity_processed >= 0 AND rejected_quantity >= 0 AND wastage_quantity >= 0)
);

CREATE INDEX IF NOT EXISTS idx_job_operations_job ON job_operations(job_id);
CREATE INDEX IF NOT EXISTS idx_job_operations_operation ON job_operations(operation_id);
CREATE INDEX IF NOT EXISTS idx_job_operations_date ON job_operations(operation_date);
