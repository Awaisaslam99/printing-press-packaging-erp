import { BaseRepository } from './base.repository.js';

export class DieRepository extends BaseRepository {
  constructor() {
    super('dies');
  }

  // Newest dies first by default - see MachineRepository.findAll.
  findAll(options = {}) {
    return super.findAll({ orderBy: 'id', orderDir: 'DESC', ...options });
  }

  findByNumber(dieNumber) {
    const query = 'SELECT * FROM dies WHERE die_number = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(dieNumber);
  }

  findActive(options = {}) {
    const { limit = 500, offset = 0 } = options;
    const query = `
      SELECT * FROM dies
      WHERE status = 'active' AND deleted_at IS NULL
      ORDER BY die_number ASC
      LIMIT ? OFFSET ?
    `;
    return this.db.prepare(query).all(limit, offset);
  }
}

export default DieRepository;
