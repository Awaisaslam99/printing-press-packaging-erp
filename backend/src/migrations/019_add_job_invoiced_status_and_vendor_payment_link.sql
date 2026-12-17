-- ============================================================================
-- Item 31: jobs need an "Invoiced/Closed" status so a job isn't deleted once
-- it has been billed, but it does disappear from the default Active Jobs
-- view while keeping its job_number, production history, costing and
-- invoice link intact (job.service.js sets this status automatically when
-- an invoice is generated from the job - see invoice.service.js).
--
-- SQLite can't ALTER a CHECK constraint in place, so the jobs table is
-- rebuilt with the extended status list; all existing data and indexes are
-- preserved.
-- ============================================================================
PRAGMA foreign_keys = OFF;

CREATE TABLE jobs_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL,
    title VARCHAR(255),
    description TEXT,
    quantity DECIMAL(12, 2),
    specifications TEXT,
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
    CONSTRAINT chk_job_status CHECK (status IN ('pending', 'in_progress', 'done', 'on_hold', 'cancelled', 'invoiced'))
);

INSERT INTO jobs_new (
    id, job_number, customer_id, title, description, quantity, specifications,
    invoice_id, status, job_date, due_date, notes, created_by, created_at, updated_at, deleted_at
)
SELECT
    id, job_number, customer_id, title, description, quantity, specifications,
    invoice_id, status, job_date, due_date, notes, created_by, created_at, updated_at, deleted_at
FROM jobs;

DROP TABLE jobs;
ALTER TABLE jobs_new RENAME TO jobs;

CREATE INDEX IF NOT EXISTS idx_jobs_number ON jobs(job_number);
CREATE INDEX IF NOT EXISTS idx_jobs_customer ON jobs(customer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_invoice ON jobs(invoice_id);
CREATE INDEX IF NOT EXISTS idx_jobs_title ON jobs(title);

PRAGMA foreign_keys = ON;

-- ============================================================================
-- Item 32: let a vendor payment be linked to the specific outsourced
-- transaction it settles, so the outsourced-work record can show its own
-- payment history and payable/paid/balance instead of only the partner's
-- overall ledger balance.
-- ============================================================================
ALTER TABLE vendor_payments ADD COLUMN outsourced_transaction_id INTEGER REFERENCES outsourced_transactions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_vendor_payments_outsourced_transaction ON vendor_payments(outsourced_transaction_id);
