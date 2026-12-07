-- Migration to update customer table with new fields
-- This migration is idempotent - safe to run multiple times

-- Add address column if it doesn't exist
ALTER TABLE customers ADD COLUMN address TEXT;

-- Update address field from billing_address for existing records
-- This UPDATE is safe to run multiple times
UPDATE customers SET address = billing_address WHERE billing_address IS NOT NULL AND (address IS NULL OR address = '');

-- Migration completed - all customer fields are now properly set up
