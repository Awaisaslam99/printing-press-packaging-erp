import { BaseRepository } from './base.repository.js';

export class OperatorRepository extends BaseRepository {
  constructor() {
    super('operators');
  }

  // Newest operators first by default - see MachineRepository.findAll.
  findAll(options = {}) {
    return super.findAll({ orderBy: 'id', orderDir: 'DESC', ...options });
  }

  findActive(options = {}) {
    const { limit = 500, offset = 0 } = options;
    const query = `
      SELECT * FROM operators
      WHERE status = 'active' AND deleted_at IS NULL
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;
    return this.db.prepare(query).all(limit, offset);
  }
}

export default OperatorRepository;
