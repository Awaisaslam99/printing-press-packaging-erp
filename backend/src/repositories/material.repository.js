import { BaseRepository } from './base.repository.js';

export class MaterialRepository extends BaseRepository {
  constructor() {
    super('materials');
  }

  findByCode(code) {
    const query = 'SELECT * FROM materials WHERE material_code = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(code);
  }

  findByCategory(category, options = {}) {
    const { limit = 500, offset = 0 } = options;
    const query = `
      SELECT * FROM materials
      WHERE category = ? AND deleted_at IS NULL
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;
    return this.db.prepare(query).all(category, limit, offset);
  }

  findLowStock() {
    const query = `
      SELECT * FROM materials
      WHERE deleted_at IS NULL
        AND status = 'active'
        AND current_stock <= reorder_level
      ORDER BY (current_stock - reorder_level) ASC
    `;
    return this.db.prepare(query).all();
  }

  async getNextMaterialCode() {
    // No deleted_at filter: material_code is UNIQUE across all rows, deleted
    // ones included, so a deleted material's code must still count toward
    // the next number or the new INSERT collides with it.
    const query = `
      SELECT MAX(CAST(SUBSTR(material_code, 5) AS INTEGER)) as max_num
      FROM materials
      WHERE material_code LIKE 'MAT%'
    `;
    const row = await this.db.prepare(query).get();
    const maxNum = Number(row?.max_num || 0);
    const nextNumber = maxNum + 1;
    return `MAT${nextNumber.toString().padStart(3, '0')}`;
  }
}

export default MaterialRepository;
