import { BaseRepository } from './base.repository.js';
import { DatabaseError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class InvoiceItemRepository extends BaseRepository {
  constructor() {
    super('invoice_items');
  }

  async findByInvoice(invoiceId) {
    const query = `
      SELECT * FROM invoice_items 
      WHERE invoice_id = ? 
      ORDER BY line_number ASC
    `;
    const stmt = this.db.prepare(query);
    const result = stmt.all(invoiceId);
    console.log(`Invoice items for invoice ${invoiceId}:`, result);
    return result;
  }

  // Override create method to avoid deleted_at issues
  async create(data) {
    try {
      const columns = Object.keys(data);
      const placeholders = columns.map(() => '?').join(', ');
      const values = Object.values(data);

      const query = `INSERT INTO ${this.tableName} (${columns.join(', ')}) VALUES (${placeholders})`;
      const stmt = this.db.prepare(query);
      
      const result = await stmt.run(...values);
      return { id: result.lastInsertRowid, ...data };
    } catch (error) {
      logger.error(`Error creating ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to create ${this.tableName}`);
    }
  }

  deleteByInvoice(invoiceId) {
    const query = 'DELETE FROM invoice_items WHERE invoice_id = ?';
    const stmt = this.db.prepare(query);
    return stmt.run(invoiceId);
  }

  getInvoiceItemsSummary(invoiceId) {
    const query = `
      SELECT 
        COUNT(*) as item_count,
        SUM(quantity) as total_quantity,
        SUM(line_total) as total_line_amount
      FROM invoice_items 
      WHERE invoice_id = ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(invoiceId);
  }
}

export default InvoiceItemRepository;
