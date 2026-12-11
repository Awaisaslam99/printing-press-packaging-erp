-- ============================================================================
-- Phase D: Vendor Ledger & Job Costing (BRD Section 7 and Section 8)
--
-- vendor_payments  - credit entries against a partner's running balance,
--                    mirroring the payments table but for partners instead of
--                    customers, and mirroring the customer ledger's rule: one
--                    payment is one entry, never split or invoice-matched.
--
-- Vendor ledger itself is computed, not stored - same approach as the
-- customer ledger: opening_balance (partners.opening_balance) + purchases
-- (material_purchases.total_amount) + outsourced charges
-- (outsourced_transactions.processing_charges) - vendor_payments.amount.
--
-- operations.cost_rate - per-unit cost for an operation (e.g. printing,
-- lamination), so job_operations (quantity_processed) can be rolled up into
-- a job costing report per BRD Section 8, without a separate costing table.
-- Defaults to 0 so existing jobs aren't affected until rates are configured.
-- ============================================================================

CREATE TABLE IF NOT EXISTS vendor_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_number VARCHAR(50) NOT NULL UNIQUE,
    partner_id INTEGER NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    reference_number VARCHAR(100),
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_vendor_payment_amount CHECK (amount > 0),
    CONSTRAINT chk_vendor_payment_method CHECK (payment_method IN ('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other')),
    FOREIGN KEY (partner_id) REFERENCES partners(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_vendor_payments_partner ON vendor_payments(partner_id);
CREATE INDEX IF NOT EXISTS idx_vendor_payments_date ON vendor_payments(payment_date);

ALTER TABLE operations ADD COLUMN cost_rate DECIMAL(12, 2) NOT NULL DEFAULT 0;
