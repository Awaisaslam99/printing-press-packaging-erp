-- ============================================================================
-- Item 35: let a material-use entry optionally reference the specific job
-- operation it was used for, so usage and operation progress stay separate
-- but linked records (logging material use never marks the operation done -
-- see job.service.js / job-operation.repository.js, which are untouched by
-- this column). job.service.js validates this is one of the job's actual
-- required operations (job_required_operations), not any operation at all.
-- ============================================================================
ALTER TABLE material_consumption ADD COLUMN operation_id INTEGER REFERENCES operations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_material_consumption_operation ON material_consumption(operation_id);
