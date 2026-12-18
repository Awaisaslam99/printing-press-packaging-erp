import { BaseRepository } from './base.repository.js';

export class JobRepository extends BaseRepository {
  constructor() {
    super('jobs');
  }

  findByNumber(jobNumber) {
    const query = 'SELECT * FROM jobs WHERE job_number = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(jobNumber);
  }

  async search(options = {}) {
    const { limit = 100, offset = 0, status = '', customerId = null, term = '', unbilled = false, includeInvoiced = false } = options;

    const conditions = ['j.deleted_at IS NULL'];
    const params = [];

    if (status) {
      conditions.push('j.status = ?');
      params.push(status);
    } else if (!includeInvoiced) {
      // Item 31: once a job is invoiced it is closed - keep it out of the
      // default Active Jobs view (it's still reachable by filtering for the
      // "invoiced" status, or passing includeInvoiced explicitly).
      conditions.push("j.status != 'invoiced'");
    }

    if (customerId) {
      conditions.push('j.customer_id = ?');
      params.push(customerId);
    }

    if (unbilled) {
      conditions.push('j.invoice_id IS NULL');
    }

    if (term) {
      conditions.push('(j.job_number LIKE ? OR j.title LIKE ? OR c.name LIKE ? OR c.business_name LIKE ?)');
      const likeTerm = `%${term}%`;
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const query = `
      SELECT j.*, c.name as customer_name, c.business_name as customer_business_name
      FROM jobs j
      JOIN customers c ON c.id = j.customer_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY j.job_date DESC, j.id DESC
      LIMIT ? OFFSET ?
    `;

    return this.db.prepare(query).all(...params, limit, offset);
  }

  async getNextJobNumber() {
    const query = `
      SELECT job_number FROM jobs
      WHERE job_number LIKE 'JOB-%'
      ORDER BY job_number DESC
    `;
    const rows = await this.db.prepare(query).all();

    let maxNum = 0;
    for (const row of rows) {
      if (row && row.job_number) {
        const parts = row.job_number.split('-');
        if (parts.length >= 2 && parts[0] === 'JOB') {
          const num = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      }
    }

    const nextNumber = maxNum + 1;
    return `JOB-${nextNumber.toString().padStart(4, '0')}`;
  }

  async getRequiredOperationIds(jobId) {
    const rows = await this.db.prepare('SELECT operation_id FROM job_required_operations WHERE job_id = ?').all(jobId);
    return rows.map((r) => r.operation_id);
  }

  async setRequiredOperations(jobId, operationIds) {
    const ids = Array.isArray(operationIds) ? [...new Set(operationIds.map((id) => Number(id)))] : [];
    await this.db.prepare('DELETE FROM job_required_operations WHERE job_id = ?').run(jobId);
    const insert = this.db.prepare('INSERT INTO job_required_operations (job_id, operation_id) VALUES (?, ?)');
    for (const operationId of ids) {
      await insert.run(jobId, operationId);
    }
    return ids;
  }
}

export default JobRepository;
