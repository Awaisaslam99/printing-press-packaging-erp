-- ============================================================================
-- Phase E: manual customer ledger adjustments + machine tracking on expenses
-- ============================================================================

-- ----------------------------------------------------------------------------
-- CUSTOMER LEDGER ENTRIES (manual debit/credit journal)
-- The customer ledger (reports.service.js getCustomerLedger) is computed from
-- invoices + payments only - there's no place for a correction, write-off, or
-- opening-balance-adjustment entry. This table holds those manual entries;
-- getCustomerLedger folds them into the balance alongside invoices/payments.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_ledger_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    entry_type VARCHAR(10) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    description VARCHAR(500) NOT NULL,
    entry_date DATE NOT NULL,
    created_by INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_ledger_entry_amount CHECK (amount > 0),
    CONSTRAINT chk_ledger_entry_type CHECK (entry_type IN ('debit', 'credit'))
);

CREATE INDEX IF NOT EXISTS idx_customer_ledger_entries_customer ON customer_ledger_entries(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_ledger_entries_date ON customer_ledger_entries(entry_date);

-- ----------------------------------------------------------------------------
-- EXPENSES: optional machine link (ties repair/maintenance cost to a machine)
-- ----------------------------------------------------------------------------
ALTER TABLE expenses ADD COLUMN machine_id INTEGER REFERENCES machines(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_expenses_machine ON expenses(machine_id);
