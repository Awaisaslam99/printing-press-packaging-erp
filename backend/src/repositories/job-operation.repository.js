import { BaseRepository } from './base.repository.js';

export class JobOperationRepository extends BaseRepository {
  constructor() {
    super('job_operations');
  }

  // "in sequence" per BRD Section 2 - ordered by the master operation list's
  // sort_order (Printing before Lamination before Die Cutting, etc.), then by
  // when each entry was actually logged.
  findByJob(jobId) {
    // operation_name/cost_rate prefer the snapshot taken when this row was
    // logged (see migration 016) over the live operations join, so editing
    // the master Operation later never rewrites this job's history.
    const query = `
      SELECT
        jo.*,
        COALESCE(jo.operation_name_snapshot, o.name) as operation_name,
        COALESCE(jo.cost_rate_snapshot, o.cost_rate) as cost_rate,
        o.sort_order as operation_sort_order,
        op.name as operator_name,
        m.name as machine_name,
        d.die_number
      FROM job_operations jo
      JOIN operations o ON o.id = jo.operation_id
      LEFT JOIN operators op ON op.id = jo.operator_id
      LEFT JOIN machines m ON m.id = jo.machine_id
      LEFT JOIN dies d ON d.id = jo.die_id
      WHERE jo.job_id = ? AND jo.deleted_at IS NULL
      ORDER BY o.sort_order ASC, jo.operation_date ASC, jo.id ASC
    `;
    return this.db.prepare(query).all(jobId);
  }

  deleteByJob(jobId) {
    const query = 'DELETE FROM job_operations WHERE job_id = ?';
    return this.db.prepare(query).run(jobId);
  }
}

export default JobOperationRepository;
