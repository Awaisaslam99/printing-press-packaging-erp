-- ============================================================================
-- Phase C: Outsourcing & Inventory (BRD Section 3 and Section 6)
--
-- material_purchases   - vendor -> material batch, quantity/rate, optional job
-- material_consumption - job -> material, actual use/returns/wastage, optional
--                        link back to the purchase batch it came from
-- outsourced_transactions - partner, job, material ownership, sheets sent/
--                        returned, processing charges (feeds Phase D's
--                        vendor ledger alongside material_purchases)
--
-- materials.current_stock is moved ONLY by these two paths from here on:
-- +quantity on a purchase, -(quantity_used - quantity_returned) on consumption.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- MATERIAL PURCHASES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS material_purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_number VARCHAR(50) NOT NULL UNIQUE,
    partner_id INTEGER NOT NULL,
    material_id INTEGER NOT NULL,
    job_id INTEGER,
    gsm VARCHAR(20),
    size VARCHAR(50),
    quantity DECIMAL(12, 2) NOT NULL,
    rate DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    remaining_quantity DECIMAL(12, 2) NOT NULL,
    purchase_date DATE NOT NULL,
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_purchase_quantity CHECK (quantity > 0),
    CONSTRAINT chk_purchase_remaining CHECK (remaining_quantity >= 0),
    FOREIGN KEY (partner_id) REFERENCES partners(id),
    FOREIGN KEY (material_id) REFERENCES materials(id),
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_material_purchases_partner ON material_purchases(partner_id);
CREATE INDEX IF NOT EXISTS idx_material_purchases_material ON material_purchases(material_id);
CREATE INDEX IF NOT EXISTS idx_material_purchases_job ON material_purchases(job_id);
CREATE INDEX IF NOT EXISTS idx_material_purchases_date ON material_purchases(purchase_date);

-- ----------------------------------------------------------------------------
-- MATERIAL CONSUMPTION (links a purchase batch, if known, to the job that
-- actually used the material - BRD Section 6 / Section 12)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS material_consumption (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    material_id INTEGER NOT NULL,
    purchase_id INTEGER,
    quantity_used DECIMAL(12, 2) NOT NULL DEFAULT 0,
    quantity_returned DECIMAL(12, 2) NOT NULL DEFAULT 0,
    quantity_wastage DECIMAL(12, 2) NOT NULL DEFAULT 0,
    consumption_date DATE NOT NULL,
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_consumption_used CHECK (quantity_used >= 0),
    CONSTRAINT chk_consumption_returned CHECK (quantity_returned >= 0),
    CONSTRAINT chk_consumption_wastage CHECK (quantity_wastage >= 0),
    FOREIGN KEY (job_id) REFERENCES jobs(id),
    FOREIGN KEY (material_id) REFERENCES materials(id),
    FOREIGN KEY (purchase_id) REFERENCES material_purchases(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_material_consumption_job ON material_consumption(job_id);
CREATE INDEX IF NOT EXISTS idx_material_consumption_material ON material_consumption(material_id);
CREATE INDEX IF NOT EXISTS idx_material_consumption_purchase ON material_consumption(purchase_id);

-- ----------------------------------------------------------------------------
-- OUTSOURCED TRANSACTIONS (BRD Section 3 - whose material, what moved, what's
-- owed, tied back to the job; processing_charges + partner balance feed the
-- Vendor Ledger in Phase D)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS outsourced_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_number VARCHAR(50) NOT NULL UNIQUE,
    partner_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    material_ownership VARCHAR(20) NOT NULL DEFAULT 'our_stock',
    material_id INTEGER,
    paper_type VARCHAR(100),
    gsm VARCHAR(20),
    quantity_supplied DECIMAL(12, 2) NOT NULL DEFAULT 0,
    sheets_sent DECIMAL(12, 2) NOT NULL DEFAULT 0,
    sheets_returned DECIMAL(12, 2) NOT NULL DEFAULT 0,
    actual_consumption DECIMAL(12, 2) NOT NULL DEFAULT 0,
    wastage DECIMAL(12, 2) NOT NULL DEFAULT 0,
    processing_charges DECIMAL(12, 2) NOT NULL DEFAULT 0,
    date_sent DATE NOT NULL,
    date_received DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'sent',
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_outsourced_ownership CHECK (material_ownership IN ('our_stock', 'partner_stock')),
    CONSTRAINT chk_outsourced_status CHECK (status IN ('sent', 'received', 'completed')),
    FOREIGN KEY (partner_id) REFERENCES partners(id),
    FOREIGN KEY (job_id) REFERENCES jobs(id),
    FOREIGN KEY (material_id) REFERENCES materials(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_outsourced_partner ON outsourced_transactions(partner_id);
CREATE INDEX IF NOT EXISTS idx_outsourced_job ON outsourced_transactions(job_id);
CREATE INDEX IF NOT EXISTS idx_outsourced_status ON outsourced_transactions(status);
