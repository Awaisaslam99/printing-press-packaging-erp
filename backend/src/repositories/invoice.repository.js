import { BaseRepository } from './base.repository.js';

export class InvoiceRepository extends BaseRepository {
  constructor() {
    super('invoices');
  }

  findByNumber(invoiceNumber) {
    const query = 'SELECT * FROM invoices WHERE invoice_number = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return stmt.get(invoiceNumber);
  }

  findByCustomer(customerId, options = {}) {
    const { limit = 100, offset = 0 } = options;
    
    console.log(`Finding invoices for customer ID: ${customerId}`);
    
    const query = `
      SELECT * FROM invoices 
      WHERE customer_id = ? AND deleted_at IS NULL 
      ORDER BY invoice_date DESC 
      LIMIT ? OFFSET ?
    `;
    
    const stmt = this.db.prepare(query);
    return stmt.all(customerId, limit, offset);
  }

  // Fallback method for walk-through customers where customer_id might not be set
  findByCustomerName(customerName, options = {}) {
    const { limit = 100, offset = 0 } = options;
    
    console.log(`Finding invoices for customer name: ${customerName}`);
    
    const query = `
      SELECT * FROM invoices 
      WHERE customer_name = ? AND deleted_at IS NULL 
      ORDER BY invoice_date DESC 
      LIMIT ? OFFSET ?
    `;
    
    const stmt = this.db.prepare(query);
    const results = stmt.all(customerName, limit, offset);
    
    console.log(`Found ${results.length} invoices for customer name ${customerName}:`, results);
    
    return results;
  }

  findByStatus(status, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM invoices 
      WHERE status = ? AND deleted_at IS NULL 
      ORDER BY invoice_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(status, limit, offset);
  }

  findByPaymentStatus(paymentStatus, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM invoices 
      WHERE payment_status = ? AND deleted_at IS NULL 
      ORDER BY due_date ASC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(paymentStatus, limit, offset);
  }

  getOutstandingInvoices() {
    const query = `
      SELECT 
        i.id,
        i.invoice_number,
        c.name as customer_name,
        i.invoice_date,
        i.due_date,
        i.total_amount,
        i.amount_paid,
        i.amount_due,
        i.status,
        CASE 
          WHEN i.due_date < DATE('now') AND i.payment_status != 'paid' THEN 'overdue'
          WHEN i.due_date = DATE('now') AND i.payment_status != 'paid' THEN 'due_today'
          ELSE 'upcoming'
        END as aging_status,
        CAST((julianday(DATE('now')) - julianday(i.due_date)) AS INTEGER) as days_overdue
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      WHERE i.payment_status != 'paid' AND i.deleted_at IS NULL
      ORDER BY i.due_date ASC
    `;
    const stmt = this.db.prepare(query);
    return stmt.all();
  }

  getMonthlyRevenue(year, month) {
    const query = `
      SELECT 
        strftime('%Y-%m', i.invoice_date) as month,
        COUNT(DISTINCT i.id) as invoice_count,
        SUM(i.total_amount) as total_revenue,
        SUM(i.amount_paid) as amount_collected,
        SUM(i.amount_due) as amount_outstanding
      FROM invoices i
      WHERE strftime('%Y', i.invoice_date) = ? 
        AND strftime('%m', i.invoice_date) = ?
        AND i.deleted_at IS NULL 
        AND i.status != 'cancelled'
      GROUP BY strftime('%Y-%m', i.invoice_date)
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(year, month);
  }

  getDailyRevenue(date) {
    const query = `
      SELECT 
        DATE(i.invoice_date) as date,
        COUNT(DISTINCT i.id) as invoice_count,
        SUM(i.total_amount) as total_revenue,
        SUM(i.amount_paid) as amount_collected,
        SUM(i.amount_due) as amount_outstanding
      FROM invoices i
      WHERE DATE(i.invoice_date) = ?
        AND i.deleted_at IS NULL 
        AND i.status != 'cancelled'
      GROUP BY DATE(i.invoice_date)
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(date);
  }

  getRevenueRange(startDate, endDate) {
    const query = `
      SELECT 
        strftime('%Y-%m-%d', i.invoice_date) as date,
        COUNT(DISTINCT i.id) as invoice_count,
        SUM(i.total_amount) as total_revenue,
        SUM(i.amount_paid) as amount_collected,
        SUM(i.amount_due) as amount_outstanding
      FROM invoices i
      WHERE DATE(i.invoice_date) BETWEEN ? AND ?
        AND i.deleted_at IS NULL 
        AND i.status != 'cancelled'
      GROUP BY strftime('%Y-%m-%d', i.invoice_date)
      ORDER BY i.invoice_date ASC
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(startDate, endDate);
  }
}

export default InvoiceRepository;
