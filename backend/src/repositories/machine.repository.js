import { BaseRepository } from './base.repository.js';

export class MachineRepository extends BaseRepository {
  constructor() {
    super('machines');
  }

  findActive(options = {}) {
    const { limit = 500, offset = 0 } = options;
    const query = `
      SELECT * FROM machines
      WHERE status = 'active' AND deleted_at IS NULL
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;
    return this.db.prepare(query).all(limit, offset);
  }
}

export default MachineRepository;
