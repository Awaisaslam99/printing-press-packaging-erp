-- ============================================================================
-- Item 37: a general customer payment (no invoice picked) previously only
-- credited customers.advance_balance - it never touched any invoice's
-- amount_paid/amount_due/payment_status, so the Invoices page kept showing
-- "Unpaid" even once the customer's aggregate balance looked settled.
--
-- payment_allocations records exactly which invoice(s) a payment actually
-- settled and for how much, so payment.service.js can:
--  - apply a general payment across the customer's oldest outstanding
--    invoices first (a real waterfall, matching what the Record Payment
--    modal already told the user it does), each one fully kept in sync, and
--  - reverse a deleted payment precisely, invoice by invoice, instead of
--    only ever reversing a single invoice_id.
-- ============================================================================
CREATE TABLE IF NOT EXISTS payment_allocations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_id INTEGER NOT NULL,
    invoice_id INTEGER NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
    CONSTRAINT chk_payment_allocation_amount CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_payment_allocations_payment ON payment_allocations(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_allocations_invoice ON payment_allocations(invoice_id);
