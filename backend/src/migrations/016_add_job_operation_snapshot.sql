-- ============================================================================
-- job_operations: snapshot the operation's name/cost_rate at the time the
-- work was logged.
--
-- job-operation.repository.js previously joined live to the `operations`
-- table for name and cost_rate, and reports.service.js's job-costing report
-- multiplied quantity_processed by that live cost_rate. That means editing
-- an Operation's name or rate later silently rewrites the cost of every past
-- job that used it, which is wrong for closed jobs and already-sent invoices.
-- These two columns capture the value actually in effect when each
-- job_operations row was created, so later master-data edits can never
-- change a job's history.
-- ============================================================================

ALTER TABLE job_operations ADD COLUMN operation_name_snapshot VARCHAR(100);
ALTER TABLE job_operations ADD COLUMN cost_rate_snapshot DECIMAL(12, 2);

-- Backfill existing rows from the operations table as it stands today - this
-- is the best available value for rows logged before this column existed;
-- it does not recover the true historical rate if it changed since.
UPDATE job_operations
SET operation_name_snapshot = (SELECT o.name FROM operations o WHERE o.id = job_operations.operation_id),
    cost_rate_snapshot = (SELECT o.cost_rate FROM operations o WHERE o.id = job_operations.operation_id)
WHERE operation_name_snapshot IS NULL;
