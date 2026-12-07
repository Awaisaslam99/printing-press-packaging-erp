-- ============================================================================
-- PRINTING PRESS ACCOUNTING SYSTEM - SQLite DATABASE SCHEMA
-- ============================================================================
-- Production-ready schema with proper relations, indexes, and constraints
-- Designed for migration to MySQL with minimal changes
-- ============================================================================

-- Enable foreign key constraints
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- ============================================================================
-- 1. USERS TABLE
-- ============================================================================
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) NOT NULL DEFAULT 'viewer',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    last_login DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_role CHECK (role IN ('admin', 'manager', 'accountant', 'viewer')),
    CONSTRAINT chk_status CHECK (status IN ('active', 'inactive', 'suspended'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_deleted_at ON users(deleted_at);

-- ============================================================================
-- 2. CUSTOMERS TABLE
-- ============================================================================
CREATE TABLE customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    mobile VARCHAR(20),
    fax VARCHAR(20),
    billing_address TEXT,
    billing_city VARCHAR(100),
    billing_state VARCHAR(100),
    billing_postal_code VARCHAR(20),
    billing_country VARCHAR(100),
    shipping_address TEXT,
    shipping_city VARCHAR(100),
    shipping_state VARCHAR(100),
    shipping_postal_code VARCHAR(20),
    shipping_country VARCHAR(100),
    tax_id VARCHAR(50),
    credit_limit DECIMAL(12, 2) DEFAULT 0,
    credit_used DECIMAL(12, 2) DEFAULT 0,
    payment_terms VARCHAR(50),
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    contact_person VARCHAR(255),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(20),
    notes TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_customer_status CHECK (status IN ('active', 'inactive', 'blocked')),
    CONSTRAINT chk_credit_limit CHECK (credit_limit >= 0),
    CONSTRAINT chk_credit_used CHECK (credit_used >= 0)
);

CREATE INDEX idx_customers_code ON customers(customer_code);
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_status ON customers(status);
CREATE INDEX idx_customers_deleted_at ON customers(deleted_at);

-- ============================================================================
-- 3. INVOICES TABLE
-- ============================================================================
CREATE TABLE invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    po_number VARCHAR(50),
    description TEXT,
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    shipping_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0,
    amount_due DECIMAL(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid',
    notes TEXT,
    terms_conditions TEXT,
    created_by INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_invoice_status CHECK (status IN ('draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'cancelled')),
    CONSTRAINT chk_payment_status CHECK (payment_status IN ('unpaid', 'partially_paid', 'paid', 'overdue')),
    CONSTRAINT chk_amounts CHECK (subtotal >= 0 AND tax_amount >= 0 AND discount_amount >= 0 AND shipping_cost >= 0 AND total_amount >= 0 AND amount_paid >= 0)
);

CREATE INDEX idx_invoices_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_customer ON invoices(customer_id);
CREATE INDEX idx_invoices_date ON invoices(invoice_date);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_payment_status ON invoices(payment_status);
CREATE INDEX idx_invoices_created_by ON invoices(created_by);
CREATE INDEX idx_invoices_deleted_at ON invoices(deleted_at);

-- ============================================================================
-- 4. INVOICE_ITEMS TABLE
-- ============================================================================
CREATE TABLE invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL,
    line_number INTEGER NOT NULL,
    description VARCHAR(500) NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    tax_rate DECIMAL(5, 2) NOT NULL DEFAULT 0,
    discount_rate DECIMAL(5, 2) NOT NULL DEFAULT 0,
    line_total DECIMAL(12, 2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    CONSTRAINT chk_item_quantity CHECK (quantity > 0),
    CONSTRAINT chk_item_price CHECK (unit_price >= 0),
    CONSTRAINT chk_item_tax_rate CHECK (tax_rate >= 0 AND tax_rate <= 100),
    CONSTRAINT chk_item_discount_rate CHECK (discount_rate >= 0 AND discount_rate <= 100)
);

CREATE INDEX idx_invoice_items_invoice ON invoice_items(invoice_id);
CREATE INDEX idx_invoice_items_line_number ON invoice_items(invoice_id, line_number);

-- ============================================================================
-- 5. PAYMENTS TABLE
-- ============================================================================
CREATE TABLE payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_number VARCHAR(50) NOT NULL UNIQUE,
    invoice_id INTEGER NOT NULL,
    customer_id INTEGER NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    reference_number VARCHAR(100),
    bank_name VARCHAR(255),
    check_number VARCHAR(50),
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

CREATE INDEX idx_payments_number ON payments(payment_number);
CREATE INDEX idx_payments_invoice ON payments(invoice_id);
CREATE INDEX idx_payments_customer ON payments(customer_id);
CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_reconciled ON payments(reconciled);
CREATE INDEX idx_payments_created_by ON payments(created_by);
CREATE INDEX idx_payments_deleted_at ON payments(deleted_at);

-- ============================================================================
-- 6. EXPENSES TABLE
-- ============================================================================
CREATE TABLE expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_number VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    description VARCHAR(500) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    expense_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    vendor_name VARCHAR(255),
    vendor_email VARCHAR(255),
    reference_number VARCHAR(100),
    receipt_url VARCHAR(500),
    notes TEXT,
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
    CONSTRAINT chk_payment_method_expense CHECK (payment_method IN ('cash', 'check', 'bank_transfer', 'credit_card', 'other'))
);

CREATE INDEX idx_expenses_number ON expenses(expense_number);
CREATE INDEX idx_expenses_category ON expenses(category);
CREATE INDEX idx_expenses_date ON expenses(expense_date);
CREATE INDEX idx_expenses_status ON expenses(status);
CREATE INDEX idx_expenses_approved ON expenses(approved);
CREATE INDEX idx_expenses_created_by ON expenses(created_by);
CREATE INDEX idx_expenses_deleted_at ON expenses(deleted_at);

-- ============================================================================
-- 7. AUDIT_LOGS TABLE
-- ============================================================================
CREATE TABLE audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    entity_type VARCHAR(100) NOT NULL,
    entity_id INTEGER NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_values TEXT,
    new_values TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_action CHECK (action IN ('create', 'read', 'update', 'delete', 'export', 'print', 'email'))
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- ============================================================================
-- 8. COMPANY_SETTINGS TABLE
-- ============================================================================
CREATE TABLE company_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name VARCHAR(255) NOT NULL,
    company_email VARCHAR(255),
    company_phone VARCHAR(20),
    company_website VARCHAR(255),
    company_logo_url VARCHAR(500),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100),
    tax_id VARCHAR(50),
    registration_number VARCHAR(100),
    currency_code VARCHAR(3) NOT NULL DEFAULT 'USD',
    timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
    financial_year_start_month INTEGER DEFAULT 1,
    invoice_prefix VARCHAR(20) DEFAULT 'INV',
    payment_prefix VARCHAR(20) DEFAULT 'PAY',
    expense_prefix VARCHAR(20) DEFAULT 'EXP',
    next_invoice_number INTEGER DEFAULT 1001,
    next_payment_number INTEGER DEFAULT 1001,
    next_expense_number INTEGER DEFAULT 1001,
    default_tax_rate DECIMAL(5, 2) DEFAULT 0,
    default_payment_terms VARCHAR(50),
    smtp_host VARCHAR(255),
    smtp_port INTEGER,
    smtp_username VARCHAR(255),
    smtp_password VARCHAR(255),
    smtp_from_email VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 9. INVOICE_TEMPLATES TABLE
-- ============================================================================
CREATE TABLE invoice_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    html_content TEXT NOT NULL,
    css_content TEXT,
    is_default BOOLEAN NOT NULL DEFAULT 0,
    created_by INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_templates_default ON invoice_templates(is_default);
CREATE INDEX idx_templates_created_by ON invoice_templates(created_by);

-- ============================================================================
-- 10. PAYMENT_METHODS TABLE
-- ============================================================================
CREATE TABLE payment_methods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO payment_methods (name, description) VALUES
('Cash', 'Cash payment'),
('Check', 'Check payment'),
('Bank Transfer', 'Direct bank transfer'),
('Credit Card', 'Credit card payment'),
('Online Payment', 'Online payment gateway'),
('Other', 'Other payment method');

-- ============================================================================
-- 11. EXPENSE_CATEGORIES TABLE
-- ============================================================================
CREATE TABLE expense_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7),
    is_active BOOLEAN NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO expense_categories (name, description, color) VALUES
('Supplies', 'Office and printing supplies', '#10b981'),
('Utilities', 'Electricity, water, gas', '#3b82f6'),
('Maintenance', 'Equipment maintenance and repairs', '#f59e0b'),
('Salaries', 'Employee salaries and wages', '#06b6d4'),
('Rent', 'Office rent and lease', '#ef4444'),
('Insurance', 'Business insurance', '#8b5cf6'),
('Marketing', 'Marketing and advertising', '#ec4899'),
('Travel', 'Travel and transportation', '#f97316'),
('Professional Services', 'Legal, accounting, consulting', '#6366f1'),
('Equipment', 'Equipment purchases', '#84cc16'),
('Other', 'Other expenses', '#64748b');

-- ============================================================================
-- TRIGGERS FOR AUDIT LOGGING
-- ============================================================================

-- Trigger for invoice updates
CREATE TRIGGER tr_invoices_audit AFTER UPDATE ON invoices
BEGIN
    INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_values, new_values)
    VALUES (NULL, 'invoice', NEW.id, 'update', 
            json_object('status', OLD.status, 'amount_paid', OLD.amount_paid),
            json_object('status', NEW.status, 'amount_paid', NEW.amount_paid));
END;

-- Trigger for payment creation
CREATE TRIGGER tr_payments_audit AFTER INSERT ON payments
BEGIN
    INSERT INTO audit_logs (user_id, entity_type, entity_id, action, new_values)
    VALUES (NEW.created_by, 'payment', NEW.id, 'create',
            json_object('amount', NEW.amount, 'invoice_id', NEW.invoice_id));
END;

-- Trigger for expense updates
CREATE TRIGGER tr_expenses_audit AFTER UPDATE ON expenses
BEGIN
    INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_values, new_values)
    VALUES (NULL, 'expense', NEW.id, 'update',
            json_object('status', OLD.status, 'approved', OLD.approved),
            json_object('status', NEW.status, 'approved', NEW.approved));
END;

-- Trigger to update invoice amount_due when payment is recorded
CREATE TRIGGER tr_update_invoice_amount_due AFTER INSERT ON payments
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

-- Trigger to update customer credit_used when invoice is created
CREATE TRIGGER tr_update_customer_credit AFTER INSERT ON invoices
BEGIN
    UPDATE customers 
    SET credit_used = credit_used + NEW.total_amount,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.customer_id;
END;

-- ============================================================================
-- VIEWS FOR REPORTING
-- ============================================================================

-- Outstanding Invoices View
CREATE VIEW v_outstanding_invoices AS
SELECT 
    i.id,
    i.invoice_number,
    c.name as customer_name,
    i.invoice_date,
    i.due_date,
    i.total_amount,
    i.amount_paid,
    i.amount_due,
    i.status,
    CASE 
        WHEN i.due_date < DATE('now') AND i.payment_status != 'paid' THEN 'overdue'
        WHEN i.due_date = DATE('now') AND i.payment_status != 'paid' THEN 'due_today'
        ELSE 'upcoming'
    END as aging_status,
    CAST((julianday(DATE('now')) - julianday(i.due_date)) AS INTEGER) as days_overdue
FROM invoices i
JOIN customers c ON i.customer_id = c.id
WHERE i.payment_status != 'paid' AND i.deleted_at IS NULL
ORDER BY i.due_date ASC;

-- Monthly Revenue View
CREATE VIEW v_monthly_revenue AS
SELECT 
    strftime('%Y-%m', i.invoice_date) as month,
    COUNT(DISTINCT i.id) as invoice_count,
    SUM(i.total_amount) as total_revenue,
    SUM(i.amount_paid) as amount_collected,
    SUM(i.amount_due) as amount_outstanding
FROM invoices i
WHERE i.deleted_at IS NULL AND i.status != 'cancelled'
GROUP BY strftime('%Y-%m', i.invoice_date)
ORDER BY month DESC;

-- Monthly Expenses View
CREATE VIEW v_monthly_expenses AS
SELECT 
    strftime('%Y-%m', e.expense_date) as month,
    e.category,
    COUNT(DISTINCT e.id) as expense_count,
    SUM(e.amount) as total_amount
FROM expenses e
WHERE e.deleted_at IS NULL AND e.status = 'approved'
GROUP BY strftime('%Y-%m', e.expense_date), e.category
ORDER BY month DESC, total_amount DESC;

-- Customer Account Summary View
CREATE VIEW v_customer_summary AS
SELECT 
    c.id,
    c.customer_code,
    c.name,
    c.email,
    COUNT(DISTINCT i.id) as total_invoices,
    SUM(CASE WHEN i.payment_status = 'paid' THEN 1 ELSE 0 END) as paid_invoices,
    SUM(i.total_amount) as total_invoiced,
    SUM(i.amount_paid) as total_paid,
    SUM(i.amount_due) as total_due,
    c.credit_limit,
    c.credit_used,
    c.credit_limit - c.credit_used as credit_available
FROM customers c
LEFT JOIN invoices i ON c.id = i.customer_id AND i.deleted_at IS NULL
WHERE c.deleted_at IS NULL
GROUP BY c.id;

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Composite indexes for common queries
CREATE INDEX idx_invoices_customer_status ON invoices(customer_id, status);
CREATE INDEX idx_invoices_date_status ON invoices(invoice_date, status);
CREATE INDEX idx_payments_invoice_status ON payments(invoice_id, status);
CREATE INDEX idx_expenses_date_category ON expenses(expense_date, category);

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
