import { BaseRepository } from './base.repository.js';

export class MaterialPurchaseRepository extends BaseRepository {
  constructor() {
    super('material_purchases');
  }

  async search(options = {}) {
    const { limit = 100, offset = 0, partnerId = null, materialId = null, jobId = null } = options;

    const conditions = ['mp.deleted_at IS NULL'];
    const params = [];

    if (partnerId) {
      conditions.push('mp.partner_id = ?');
      params.push(partnerId);
    }
    if (materialId) {
      conditions.push('mp.material_id = ?');
      params.push(materialId);
    }
    if (jobId) {
      conditions.push('mp.job_id = ?');
      params.push(jobId);
    }

    const query = `
      SELECT mp.*, p.name as partner_name, m.name as material_name, m.unit as material_unit, j.job_number
      FROM material_purchases mp
      JOIN partners p ON p.id = mp.partner_id
      JOIN materials m ON m.id = mp.material_id
      LEFT JOIN jobs j ON j.id = mp.job_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY mp.purchase_date DESC, mp.id DESC
      LIMIT ? OFFSET ?
    `;

    return this.db.prepare(query).all(...params, limit, offset);
  }

  async getNextPurchaseNumber() {
    const rows = await this.db.prepare(
      `SELECT purchase_number FROM material_purchases WHERE purchase_number LIKE 'PUR-%' ORDER BY purchase_number DESC`
    ).all();

    let maxNum = 0;
    for (const row of rows) {
      if (row && row.purchase_number) {
        const parts = row.purchase_number.split('-');
        if (parts.length >= 2 && parts[0] === 'PUR') {
          const num = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(num) && num > maxNum) maxNum = num;
        }
      }
    }

    return `PUR-${(maxNum + 1).toString().padStart(4, '0')}`;
  }
}

export default MaterialPurchaseRepository;
