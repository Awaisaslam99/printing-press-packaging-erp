-- ============================================================================
-- Removes tr_update_invoice_amount_due, a DB trigger from migration 009 that
-- updated invoices.amount_paid/amount_due/payment_status on every payment
-- insert using the full NEW.amount with no capping at the invoice's due
-- amount. The application layer (payment.service.js recordPayment, and
-- invoice.service.js's advance-balance auto-apply) now does this correctly
-- itself - capped at the invoice's amount_due, with any overflow routed to
-- the customer's advance balance - and its UPDATE already runs right after
-- every INSERT into payments, so the trigger was redundant. Having the same
-- job done in two places (DB trigger + app code) risked them silently
-- diverging if either changed independently; the app-level logic is now the
-- single source of truth.
--
-- tr_payments_insert (audit logging) is untouched - it is unrelated.
-- ============================================================================

DROP TRIGGER IF EXISTS tr_update_invoice_amount_due;
