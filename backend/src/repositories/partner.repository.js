import { BaseRepository } from './base.repository.js';

export class PartnerRepository extends BaseRepository {
  constructor() {
    super('partners');
  }

  findByCode(code) {
    const query = 'SELECT * FROM partners WHERE partner_code = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(code);
  }

  async findAll(options = {}) {
    const { limit = 100, offset = 0, search = '' } = options;
    const searchTerm = search ? `%${search}%` : null;

    if (searchTerm) {
      const query = `
        SELECT * FROM partners
        WHERE deleted_at IS NULL
          AND (name LIKE ? OR partner_code LIKE ?)
        ORDER BY name ASC
        LIMIT ? OFFSET ?
      `;
      return this.db.prepare(query).all(searchTerm, searchTerm, limit, offset);
    }

    const query = `
      SELECT * FROM partners
      WHERE deleted_at IS NULL
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;
    return this.db.prepare(query).all(limit, offset);
  }

  async getNextPartnerCode() {
    const query = `
      SELECT MAX(CAST(SUBSTR(partner_code, 5) AS INTEGER)) as max_num
      FROM partners
      WHERE partner_code LIKE 'PTR%'
        AND deleted_at IS NULL
    `;
    const row = await this.db.prepare(query).get();
    const maxNum = Number(row?.max_num || 0);
    const nextNumber = maxNum + 1;
    return `PTR${nextNumber.toString().padStart(3, '0')}`;
  }
}

export default PartnerRepository;
