import { BaseRepository } from './base.repository.js';

export class MaterialConsumptionRepository extends BaseRepository {
  constructor() {
    super('material_consumption');
  }

  async findByJob(jobId) {
    const query = `
      SELECT mc.*, m.name as material_name, m.unit as material_unit, mp.purchase_number, o.name as operation_name
      FROM material_consumption mc
      JOIN materials m ON m.id = mc.material_id
      LEFT JOIN material_purchases mp ON mp.id = mc.purchase_id
      LEFT JOIN operations o ON o.id = mc.operation_id
      WHERE mc.job_id = ? AND mc.deleted_at IS NULL
      ORDER BY mc.consumption_date DESC, mc.id DESC
    `;
    return this.db.prepare(query).all(jobId);
  }

  async search(options = {}) {
    const { limit = 100, offset = 0, materialId = null, jobId = null } = options;

    const conditions = ['mc.deleted_at IS NULL'];
    const params = [];

    if (materialId) {
      conditions.push('mc.material_id = ?');
      params.push(materialId);
    }
    if (jobId) {
      conditions.push('mc.job_id = ?');
      params.push(jobId);
    }

    const query = `
      SELECT mc.*, m.name as material_name, m.unit as material_unit, j.job_number, mp.purchase_number, o.name as operation_name
      FROM material_consumption mc
      JOIN materials m ON m.id = mc.material_id
      JOIN jobs j ON j.id = mc.job_id
      LEFT JOIN material_purchases mp ON mp.id = mc.purchase_id
      LEFT JOIN operations o ON o.id = mc.operation_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY mc.consumption_date DESC, mc.id DESC
      LIMIT ? OFFSET ?
    `;

    return this.db.prepare(query).all(...params, limit, offset);
  }
}

export default MaterialConsumptionRepository;
