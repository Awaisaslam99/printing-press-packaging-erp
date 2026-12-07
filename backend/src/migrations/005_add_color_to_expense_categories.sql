-- Add color column to expense_categories table
-- Migration: 005_add_color_to_expense_categories.sql

ALTER TABLE expense_categories ADD COLUMN color VARCHAR(7);

-- Update existing expense categories with default colors
UPDATE expense_categories SET color = '#10b981' WHERE name = 'Supplies';
UPDATE expense_categories SET color = '#3b82f6' WHERE name = 'Utilities';
UPDATE expense_categories SET color = '#f59e0b' WHERE name = 'Maintenance';
UPDATE expense_categories SET color = '#06b6d4' WHERE name = 'Salaries';
UPDATE expense_categories SET color = '#ef4444' WHERE name = 'Rent';
UPDATE expense_categories SET color = '#8b5cf6' WHERE name = 'Insurance';
UPDATE expense_categories SET color = '#ec4899' WHERE name = 'Marketing';
UPDATE expense_categories SET color = '#f97316' WHERE name = 'Travel';
UPDATE expense_categories SET color = '#6366f1' WHERE name = 'Professional Services';
UPDATE expense_categories SET color = '#84cc16' WHERE name = 'Equipment';
UPDATE expense_categories SET color = '#64748b' WHERE name = 'Other';

-- Set a default color for any categories that don't have one
UPDATE expense_categories SET color = '#64748b' WHERE color IS NULL;
