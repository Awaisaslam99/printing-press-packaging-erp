import { BaseRepository } from './base.repository.js';

export class PaymentRepository extends BaseRepository {
  constructor() {
    super('payments');
  }

  findByNumber(paymentNumber) {
    const query = 'SELECT * FROM payments WHERE payment_number = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return stmt.get(paymentNumber);
  }

  findByInvoice(invoiceId, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM payments 
      WHERE invoice_id = ? AND deleted_at IS NULL 
      ORDER BY payment_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(invoiceId, limit, offset);
  }

  findByCustomer(customerId, options = {}) {
    const { limit = 100, offset = 0 } = options;
    
    console.log(`Finding payments for customer ID: ${customerId}`);
    
    const query = `
      SELECT * FROM payments 
      WHERE customer_id = ? AND deleted_at IS NULL 
      ORDER BY payment_date DESC 
      LIMIT ? OFFSET ?
    `;
    
    const stmt = this.db.prepare(query);
    return stmt.all(customerId, limit, offset);
  }

  // Fallback method for walk-through customers where customer_id might not be set
  findByCustomerName(customerName, options = {}) {
    const { limit = 100, offset = 0 } = options;
    
    console.log(`Finding payments for customer name: ${customerName}`);
    
    const query = `
      SELECT * FROM payments 
      WHERE customer_name = ? AND deleted_at IS NULL 
      ORDER BY payment_date DESC 
      LIMIT ? OFFSET ?
    `;
    
    const stmt = this.db.prepare(query);
    const results = stmt.all(customerName, limit, offset);
    
    console.log(`Found ${results.length} payments for customer name ${customerName}:`, results);
    
    return results;
  }

  findByStatus(status, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM payments 
      WHERE status = ? AND deleted_at IS NULL 
      ORDER BY payment_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(status, limit, offset);
  }

  findUnreconciled(options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM payments 
      WHERE reconciled = 0 AND status = 'completed' AND deleted_at IS NULL 
      ORDER BY payment_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(limit, offset);
  }

  getPaymentSummary(invoiceId) {
    const query = `
      SELECT 
        COUNT(*) as payment_count,
        SUM(amount) as total_paid,
        SUM(CASE WHEN reconciled = 1 THEN amount ELSE 0 END) as reconciled_amount,
        SUM(CASE WHEN reconciled = 0 THEN amount ELSE 0 END) as unreconciled_amount
      FROM payments 
      WHERE invoice_id = ? AND status = 'completed' AND deleted_at IS NULL
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(invoiceId);
  }

  getDailyPayments(date) {
    const query = `
      SELECT 
        DATE(p.payment_date) as date,
        COUNT(*) as payment_count,
        SUM(p.amount) as total_amount,
        p.payment_method
      FROM payments p
      WHERE DATE(p.payment_date) = ? AND p.status = 'completed' AND p.deleted_at IS NULL
      GROUP BY DATE(p.payment_date), p.payment_method
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(date);
  }

  getMonthlyPayments(year, month) {
    const query = `
      SELECT 
        strftime('%Y-%m', p.payment_date) as month,
        COUNT(*) as payment_count,
        SUM(p.amount) as total_amount
      FROM payments p
      WHERE strftime('%Y', p.payment_date) = ? 
        AND strftime('%m', p.payment_date) = ?
        AND p.status = 'completed' 
        AND p.deleted_at IS NULL
      GROUP BY strftime('%Y-%m', p.payment_date)
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(year, month);
  }

  getPaymentsByMethod(startDate, endDate) {
    const query = `
      SELECT 
        p.payment_method,
        COUNT(*) as payment_count,
        SUM(p.amount) as total_amount
      FROM payments p
      WHERE DATE(p.payment_date) BETWEEN ? AND ?
        AND p.status = 'completed' 
        AND p.deleted_at IS NULL
      GROUP BY p.payment_method
      ORDER BY total_amount DESC
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(startDate, endDate);
  }

  reconcile(paymentId, userId) {
    const query = `
      UPDATE payments 
      SET reconciled = 1, reconciled_at = CURRENT_TIMESTAMP, reconciled_by = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.run(userId, paymentId);
  }
}

export default PaymentRepository;
