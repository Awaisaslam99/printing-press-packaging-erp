-- ============================================================================
-- jobs: separate Job Title from the customer, plus order quantity and
-- specifications fields.
--
-- The jobs table previously had only `description` and `notes` - there was
-- no dedicated title, so the UI fell back to showing the customer's name
-- where a job title belongs. These columns give the New Job form somewhere
-- real to put a title, quantity and specs.
-- ============================================================================

ALTER TABLE jobs ADD COLUMN title VARCHAR(255);
ALTER TABLE jobs ADD COLUMN quantity DECIMAL(12, 2);
ALTER TABLE jobs ADD COLUMN specifications TEXT;

-- Backfill existing jobs with a usable title so old records aren't blank.
UPDATE jobs
SET title = 'Job ' || job_number
WHERE title IS NULL;

CREATE INDEX IF NOT EXISTS idx_jobs_title ON jobs(title);
