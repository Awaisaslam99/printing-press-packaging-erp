import { BaseRepository } from './base.repository.js';

export class LedgerEntryRepository extends BaseRepository {
  constructor() {
    super('customer_ledger_entries');
  }

  async search(options = {}) {
    const { limit = 100, offset = 0, customerId = null } = options;

    const conditions = ['cle.deleted_at IS NULL'];
    const params = [];

    if (customerId) {
      conditions.push('cle.customer_id = ?');
      params.push(customerId);
    }

    const query = `
      SELECT cle.*, c.name as customer_name
      FROM customer_ledger_entries cle
      JOIN customers c ON c.id = cle.customer_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY cle.entry_date DESC, cle.id DESC
      LIMIT ? OFFSET ?
    `;

    return this.db.prepare(query).all(...params, limit, offset);
  }
}

export default LedgerEntryRepository;
