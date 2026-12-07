import { BaseRepository } from './base.repository.js';

export class OperationRepository extends BaseRepository {
  constructor() {
    super('operations');
  }

  findActive() {
    const query = `
      SELECT * FROM operations
      WHERE is_active = 1 AND deleted_at IS NULL
      ORDER BY sort_order ASC, name ASC
    `;
    return this.db.prepare(query).all();
  }

  findByName(name) {
    const query = 'SELECT * FROM operations WHERE name = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(name);
  }
}

export default OperationRepository;
