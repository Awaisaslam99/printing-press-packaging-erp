import { BaseRepository } from './base.repository.js';

export class VendorPaymentRepository extends BaseRepository {
  constructor() {
    super('vendor_payments');
  }

  async search(options = {}) {
    const { limit = 100, offset = 0, partnerId = null, outsourcedTransactionId = null } = options;

    const conditions = ['vp.deleted_at IS NULL'];
    const params = [];

    if (partnerId) {
      conditions.push('vp.partner_id = ?');
      params.push(partnerId);
    }

    if (outsourcedTransactionId) {
      conditions.push('vp.outsourced_transaction_id = ?');
      params.push(outsourcedTransactionId);
    }

    const query = `
      SELECT vp.*, p.name as partner_name
      FROM vendor_payments vp
      JOIN partners p ON p.id = vp.partner_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY vp.payment_date DESC, vp.id DESC
      LIMIT ? OFFSET ?
    `;

    return this.db.prepare(query).all(...params, limit, offset);
  }

  // Item 32: payment history for a single outsourced-work record.
  async findByOutsourcedTransaction(outsourcedTransactionId) {
    const query = `
      SELECT vp.*, p.name as partner_name
      FROM vendor_payments vp
      JOIN partners p ON p.id = vp.partner_id
      WHERE vp.outsourced_transaction_id = ? AND vp.deleted_at IS NULL
      ORDER BY vp.payment_date DESC, vp.id DESC
    `;
    return this.db.prepare(query).all(outsourcedTransactionId);
  }

  async getNextPaymentNumber() {
    const rows = await this.db.prepare(
      `SELECT payment_number FROM vendor_payments WHERE payment_number LIKE 'VPAY-%' ORDER BY payment_number DESC`
    ).all();

    let maxNum = 0;
    for (const row of rows) {
      if (row && row.payment_number) {
        const parts = row.payment_number.split('-');
        if (parts.length >= 2 && parts[0] === 'VPAY') {
          const num = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(num) && num > maxNum) maxNum = num;
        }
      }
    }

    return `VPAY-${(maxNum + 1).toString().padStart(4, '0')}`;
  }
}

export default VendorPaymentRepository;
