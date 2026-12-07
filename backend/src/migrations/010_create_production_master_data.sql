-- ============================================================================
-- Phase A master data: machines, operators, operations, dies, partners, materials
-- Foundation tables for Jobs & Production Tracking (Phase B) and beyond.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- MACHINES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS machines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL,
    machine_type VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_machine_status CHECK (status IN ('active', 'inactive', 'under_maintenance'))
);

CREATE INDEX IF NOT EXISTS idx_machines_name ON machines(name);
CREATE INDEX IF NOT EXISTS idx_machines_status ON machines(status);

-- ----------------------------------------------------------------------------
-- OPERATORS (shop-floor staff - separate from users, which is for app logins)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS operators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_operator_status CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_operators_name ON operators(name);
CREATE INDEX IF NOT EXISTS idx_operators_status ON operators(status);

-- ----------------------------------------------------------------------------
-- OPERATIONS (configurable master list - BRD Section 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS operations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    requires_die BOOLEAN NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME
);

CREATE INDEX IF NOT EXISTS idx_operations_name ON operations(name);
CREATE INDEX IF NOT EXISTS idx_operations_sort ON operations(sort_order);

INSERT OR IGNORE INTO operations (name, requires_die, sort_order) VALUES
    ('Printing', 0, 1),
    ('Matt Lamination', 0, 2),
    ('Gloss Lamination', 0, 3),
    ('Spot UV', 0, 4),
    ('Die Cutting', 1, 5),
    ('Cutting', 0, 6),
    ('Creasing', 0, 7),
    ('Pasting', 0, 8),
    ('Foil / Hot Stamping', 0, 9),
    ('Embossing', 1, 10),
    ('Quality Checking', 0, 11),
    ('Packing', 0, 12);

-- ----------------------------------------------------------------------------
-- DIES (die number/type, referenced optionally by die-cutting/embossing jobs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    die_number VARCHAR(100) NOT NULL UNIQUE,
    die_type VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_die_status CHECK (status IN ('active', 'retired'))
);

CREATE INDEX IF NOT EXISTS idx_dies_number ON dies(die_number);
CREATE INDEX IF NOT EXISTS idx_dies_status ON dies(status);

-- ----------------------------------------------------------------------------
-- PARTNERS (outsourcing subcontractors and/or material vendors - BRD Sec 3 & 7
-- note that one partner can be both, so this is a single table, not two)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    partner_type VARCHAR(20) NOT NULL DEFAULT 'both',
    phone VARCHAR(20),
    address TEXT,
    opening_balance DECIMAL(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_partner_type CHECK (partner_type IN ('material_vendor', 'outsourcing', 'both')),
    CONSTRAINT chk_partner_status CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_partners_code ON partners(partner_code);
CREATE INDEX IF NOT EXISTS idx_partners_name ON partners(name);
CREATE INDEX IF NOT EXISTS idx_partners_status ON partners(status);

-- ----------------------------------------------------------------------------
-- MATERIALS (paper, stickers, ink, lamination reels, etc. - BRD Section 6)
-- current_stock is maintained by Phase C's purchase/consumption tracking;
-- it starts at 0 here since Phase A only establishes the material catalogue.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    material_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    gsm VARCHAR(20),
    size VARCHAR(50),
    unit VARCHAR(20) NOT NULL DEFAULT 'sheet',
    reorder_level DECIMAL(12, 2) NOT NULL DEFAULT 0,
    current_stock DECIMAL(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    CONSTRAINT chk_material_category CHECK (category IN ('paper', 'sticker', 'ink', 'lamination', 'other')),
    CONSTRAINT chk_material_status CHECK (status IN ('active', 'inactive')),
    CONSTRAINT chk_material_stock CHECK (current_stock >= 0)
);

CREATE INDEX IF NOT EXISTS idx_materials_code ON materials(material_code);
CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category);
CREATE INDEX IF NOT EXISTS idx_materials_status ON materials(status);
