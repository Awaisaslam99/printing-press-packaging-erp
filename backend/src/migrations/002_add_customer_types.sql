-- Migration: Add customer types and update invoice validation
-- Date: 2025-12-17
-- Purpose: Support Business Customers and Walk-through Customers

-- Add customer_type column to customers table
ALTER TABLE customers ADD COLUMN customer_type VARCHAR(20) NOT NULL DEFAULT 'business';

-- Add business_name column for business customers
ALTER TABLE customers ADD COLUMN business_name VARCHAR(255);

-- Add cnic column for walk-through customers
ALTER TABLE customers ADD COLUMN cnic VARCHAR(20);

-- Update the constraint to include customer types
-- Note: SQLite doesn't support ALTER CONSTRAINT, so we'll handle this in application logic

-- Set default values for existing customers
UPDATE customers SET customer_type = 'business' WHERE customer_type IS NULL;

-- Create index for customer_type
CREATE INDEX idx_customers_type ON customers(customer_type);

-- Add invoice_type column to invoices table
ALTER TABLE invoices ADD COLUMN invoice_type VARCHAR(20) NOT NULL DEFAULT 'business';

-- Update existing invoices to have invoice_type
UPDATE invoices SET invoice_type = 'business' WHERE invoice_type IS NULL;

-- Create index for invoice_type
CREATE INDEX idx_invoices_type ON invoices(invoice_type);

-- Update audit_logs to track customer/invoice type changes
INSERT INTO audit_logs (entity_type, entity_id, action, new_values)
SELECT 'customers', id, 'update', json_object('customer_type', customer_type)
FROM customers WHERE customer_type = 'business';
