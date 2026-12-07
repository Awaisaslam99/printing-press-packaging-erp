-- Remove unnecessary fields from expenses table
-- Migration: 006_remove_expense_extra_fields.sql

-- SQLite doesn't support DROP COLUMN IF EXISTS, so we need to check if columns exist first
-- Remove vendor_name, reference_number, and notes columns from expenses table

-- Check if columns exist and drop them safely
-- SQLite approach: Create new table without these columns and copy data

BEGIN TRANSACTION;

-- Create new expenses table without the unwanted columns
CREATE TABLE expenses_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_number VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    description VARCHAR(500) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    expense_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    approved BOOLEAN NOT NULL DEFAULT 0,
    approved_by INTEGER,
    approved_at DATETIME,
    created_by INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_expense_amount CHECK (amount > 0),
    CONSTRAINT chk_expense_status CHECK (status IN ('pending', 'approved', 'rejected', 'reimbursed')),
    CONSTRAINT chk_payment_method_expense CHECK (payment_method IN ('cash', 'check', 'bank_transfer', 'credit_card', 'other')),
    CONSTRAINT chk_expense_category CHECK (category IN ('Utility Bill', 'Supplies', 'Maintenance', 'Travel', 'Rent', 'Salaries', 'Marketing', 'Others'))
);

-- Copy data from old table to new table (excluding the unwanted columns)
INSERT INTO expenses_new (
    id, expense_number, category, description, amount, expense_date, 
    payment_method, status, approved, approved_by, approved_at, 
    created_by, created_at, updated_at, deleted_at
)
SELECT 
    id, expense_number, category, description, amount, expense_date,
    payment_method, status, approved, approved_by, approved_at,
    created_by, created_at, updated_at, deleted_at
FROM expenses;

-- Drop the old table
DROP TABLE expenses;

-- Rename the new table to the original name
ALTER TABLE expenses_new RENAME TO expenses;

-- Recreate indexes
CREATE INDEX IF NOT EXISTS idx_expenses_number ON expenses(expense_number);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);

COMMIT;
