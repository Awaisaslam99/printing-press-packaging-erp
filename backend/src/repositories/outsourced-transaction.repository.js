import { BaseRepository } from './base.repository.js';

export class OutsourcedTransactionRepository extends BaseRepository {
  constructor() {
    super('outsourced_transactions');
  }

  async findByJob(jobId) {
    const query = `
      SELECT ot.*, p.name as partner_name, m.name as material_name
      FROM outsourced_transactions ot
      JOIN partners p ON p.id = ot.partner_id
      LEFT JOIN materials m ON m.id = ot.material_id
      WHERE ot.job_id = ? AND ot.deleted_at IS NULL
      ORDER BY ot.date_sent DESC, ot.id DESC
    `;
    return this.db.prepare(query).all(jobId);
  }

  async search(options = {}) {
    const { limit = 100, offset = 0, partnerId = null, jobId = null, status = '' } = options;

    const conditions = ['ot.deleted_at IS NULL'];
    const params = [];

    if (partnerId) {
      conditions.push('ot.partner_id = ?');
      params.push(partnerId);
    }
    if (jobId) {
      conditions.push('ot.job_id = ?');
      params.push(jobId);
    }
    if (status) {
      conditions.push('ot.status = ?');
      params.push(status);
    }

    const query = `
      SELECT ot.*, p.name as partner_name, m.name as material_name, j.job_number
      FROM outsourced_transactions ot
      JOIN partners p ON p.id = ot.partner_id
      JOIN jobs j ON j.id = ot.job_id
      LEFT JOIN materials m ON m.id = ot.material_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ot.date_sent DESC, ot.id DESC
      LIMIT ? OFFSET ?
    `;

    return this.db.prepare(query).all(...params, limit, offset);
  }

  async getNextTransactionNumber() {
    const rows = await this.db.prepare(
      `SELECT transaction_number FROM outsourced_transactions WHERE transaction_number LIKE 'OUT-%' ORDER BY transaction_number DESC`
    ).all();

    let maxNum = 0;
    for (const row of rows) {
      if (row && row.transaction_number) {
        const parts = row.transaction_number.split('-');
        if (parts.length >= 2 && parts[0] === 'OUT') {
          const num = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(num) && num > maxNum) maxNum = num;
        }
      }
    }

    return `OUT-${(maxNum + 1).toString().padStart(4, '0')}`;
  }
}

export default OutsourcedTransactionRepository;
