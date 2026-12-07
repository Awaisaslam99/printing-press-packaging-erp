-- Disable foreign keys for the transaction
PRAGMA foreign_keys = OFF;

-- Add advance_balance to customers
ALTER TABLE customers ADD COLUMN advance_balance DECIMAL(12, 2) DEFAULT 0;

-- Recreate payments table to make invoice_id nullable
CREATE TABLE payments_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_number VARCHAR(50) NOT NULL UNIQUE,
    invoice_id INTEGER,
    customer_id INTEGER NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    reference_number VARCHAR(100),
    notes TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'completed',
    reconciled BOOLEAN NOT NULL DEFAULT 0,
    reconciled_at DATETIME,
    reconciled_by INTEGER,
    created_by INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (reconciled_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_payment_amount CHECK (amount > 0),
    CONSTRAINT chk_payment_method CHECK (payment_method IN ('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other')),
    CONSTRAINT chk_payment_status CHECK (status IN ('pending', 'completed', 'failed', 'cancelled'))
);

INSERT INTO payments_new SELECT * FROM payments;

DROP TRIGGER IF EXISTS tr_payments_insert;
DROP TRIGGER IF EXISTS tr_update_invoice_amount_due;

DROP TABLE payments;
ALTER TABLE payments_new RENAME TO payments;

-- Recreate triggers
CREATE TRIGGER tr_payments_insert AFTER INSERT ON payments
BEGIN
    INSERT INTO audit_logs (user_id, entity_type, entity_id, action, new_values)
    VALUES (NEW.created_by, 'payment', NEW.id, 'create',
            json_object('amount', NEW.amount, 'invoice_id', NEW.invoice_id, 'customer_id', NEW.customer_id));
END;

-- Update invoice amount due only if invoice_id is not null
CREATE TRIGGER tr_update_invoice_amount_due AFTER INSERT ON payments
WHEN NEW.invoice_id IS NOT NULL
BEGIN
    UPDATE invoices 
    SET amount_paid = amount_paid + NEW.amount,
        amount_due = total_amount - (amount_paid + NEW.amount),
        payment_status = CASE 
            WHEN (amount_paid + NEW.amount) >= total_amount THEN 'paid'
            WHEN (amount_paid + NEW.amount) > 0 THEN 'partially_paid'
            ELSE 'unpaid'
        END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.invoice_id;
END;

CREATE INDEX idx_payments_number ON payments(payment_number);
CREATE INDEX idx_payments_invoice ON payments(invoice_id);
CREATE INDEX idx_payments_customer ON payments(customer_id);
CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_payments_status ON payments(status);

PRAGMA foreign_keys = ON;
