import { BaseRepository } from './base.repository.js';

export class CustomerRepository extends BaseRepository {
  constructor() {
    super('customers');
  }

  // Override findAll to support optional search filtering, includes invoice balance totals
  async findAll(options = {}) {
    try {
      const { limit = 20, offset = 0, orderBy = 'c.id', orderDir = 'DESC', search = '' } = options;
      const searchTerm = search ? `%${search}%` : null;

      // Base query with invoice totals joined
      // ledger_debits/ledger_credits are manual customer_ledger_entries
      // (corrections/write-offs, not real invoices or payments - see
      // LedgerEntryService) and must be folded into the same balance callers
      // see everywhere else (reports.service.js's getCustomerLedger uses the
      // same debit-increases/credit-decreases rule), or a ledger adjustment
      // never shows up in the customer/payment-screen "amount due".
      const selectClause = `
        SELECT
          c.*,
          COALESCE(SUM(CASE WHEN i.payment_status != 'paid' AND i.deleted_at IS NULL THEN i.amount_due ELSE 0 END), 0) as total_due,
          COALESCE(SUM(CASE WHEN i.deleted_at IS NULL THEN i.amount_paid ELSE 0 END), 0) as total_paid,
          COALESCE(SUM(CASE WHEN i.deleted_at IS NULL THEN i.total_amount ELSE 0 END), 0) as total_invoiced,
          COALESCE((
            SELECT SUM(amount) FROM customer_ledger_entries
            WHERE customer_id = c.id AND entry_type = 'debit' AND deleted_at IS NULL
          ), 0) as ledger_debits,
          COALESCE((
            SELECT SUM(amount) FROM customer_ledger_entries
            WHERE customer_id = c.id AND entry_type = 'credit' AND deleted_at IS NULL
          ), 0) as ledger_credits
        FROM customers c
        LEFT JOIN invoices i ON c.id = i.customer_id AND i.deleted_at IS NULL
      `;

      let query;
      let params;

      if (searchTerm) {
        query = `
          ${selectClause}
          WHERE c.deleted_at IS NULL
            AND (c.name LIKE ? OR c.business_name LIKE ? OR c.customer_code LIKE ?)
          GROUP BY c.id
          ORDER BY ${orderBy} ${orderDir}
          LIMIT ? OFFSET ?
        `;
        params = [searchTerm, searchTerm, searchTerm, limit, offset];
      } else {
        query = `
          ${selectClause}
          WHERE c.deleted_at IS NULL
          GROUP BY c.id
          ORDER BY ${orderBy} ${orderDir}
          LIMIT ? OFFSET ?
        `;
        params = [limit, offset];
      }

      const stmt = this.db.prepare(query);
      return stmt.all(...params);
    } catch (error) {
      console.error('findAll customers error:', error);
      return [];
    }
  }

  // Count customers, optionally filtered by search term
  async countWithSearch(search = '') {
    try {
      if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        const stmt = this.db.prepare(`
          SELECT COUNT(*) as count FROM customers
          WHERE deleted_at IS NULL
            AND (name LIKE ? OR business_name LIKE ? OR customer_code LIKE ?)
        `);
        const result = await stmt.get(searchTerm, searchTerm, searchTerm);
        return result.count;
      } else {
        const stmt = this.db.prepare(
          `SELECT COUNT(*) as count FROM customers WHERE deleted_at IS NULL`
        );
        const result = await stmt.get();
        return result.count;
      }
    } catch (error) {
      return 0;
    }
  }

  async resetCustomerSequence() {
    try {
      // Get the highest current customer ID
      const query = 'SELECT MAX(id) as max_id FROM customers WHERE deleted_at IS NULL';
      const stmt = this.db.prepare(query);
      const result = stmt.get();
      
      // Reset the SQLite auto-increment sequence
      const resetQuery = `UPDATE sqlite_sequence SET seq = ? WHERE name = 'customers'`;
      const resetStmt = this.db.prepare(resetQuery);
      resetStmt.run(result.max_id || 0);
      
      return { success: true, message: 'Customer sequence reset successfully' };
    } catch (error) {
      throw new Error('Failed to reset customer sequence: ' + error.message);
    }
  }

  async findByCode(code) {
    const query = 'SELECT * FROM customers WHERE customer_code = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return stmt.get(code);
  }

  findByName(name) {
    const query = 'SELECT * FROM customers WHERE name = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return stmt.get(name);
  }

  findByMobile(mobile) {
    const query = 'SELECT * FROM customers WHERE mobile = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return stmt.get(mobile);
  }

  // findByEmail method removed - email field no longer exists in customer structure

  async getNextCustomerCode() {
    // No deleted_at filter: customer_code is UNIQUE across all rows, deleted
    // ones included, so a deleted customer's code must still count toward
    // the next number or the new INSERT collides with it.
    const query = `
      SELECT MAX(CAST(SUBSTR(customer_code, 5) AS INTEGER)) as max_num
      FROM customers
      WHERE customer_code LIKE 'CUST%'
    `;
    const stmt = this.db.prepare(query);
    const row = await stmt.get();

    const maxNum = Number(row?.max_num || 0);
    const nextNumber = maxNum + 1;
    return `CUST${nextNumber.toString().padStart(3, '0')}`;
  }

  findActive(options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM customers 
      WHERE status = 'active' AND deleted_at IS NULL 
      ORDER BY name ASC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(limit, offset);
  }

  findByStatus(status, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM customers 
      WHERE status = ? AND deleted_at IS NULL 
      ORDER BY name ASC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(status, limit, offset);
  }

  getCustomerSummary(customerId) {
    // total_due is the raw sum of unpaid invoices' amount_due, unchanged -
    // net_due additionally nets out the customer's unapplied advance_balance
    // AND manual ledger debits/credits (corrections/write-offs that aren't a
    // real invoice or payment - see LedgerEntryService), using the same
    // debit-increases/credit-decreases rule as reports.service.js's
    // getCustomerLedger, so every screen agrees on one balance.
    const query = `
      SELECT
        c.id,
        c.customer_code,
        c.business_name,
        c.name,
        c.mobile,
        c.cnic,
        c.address,
        c.status,
        c.advance_balance,
        COUNT(DISTINCT i.id) as total_invoices,
        SUM(CASE WHEN i.payment_status = 'paid' THEN 1 ELSE 0 END) as paid_invoices,
        SUM(i.total_amount) as total_invoiced,
        SUM(i.amount_paid) as total_paid,
        SUM(i.amount_due) as total_due,
        COALESCE((
          SELECT SUM(amount) FROM customer_ledger_entries
          WHERE customer_id = c.id AND entry_type = 'debit' AND deleted_at IS NULL
        ), 0) as ledger_debits,
        COALESCE((
          SELECT SUM(amount) FROM customer_ledger_entries
          WHERE customer_id = c.id AND entry_type = 'credit' AND deleted_at IS NULL
        ), 0) as ledger_credits,
        MAX(
          COALESCE(SUM(i.amount_due), 0)
          + COALESCE((SELECT SUM(amount) FROM customer_ledger_entries WHERE customer_id = c.id AND entry_type = 'debit' AND deleted_at IS NULL), 0)
          - COALESCE((SELECT SUM(amount) FROM customer_ledger_entries WHERE customer_id = c.id AND entry_type = 'credit' AND deleted_at IS NULL), 0)
          - COALESCE(c.advance_balance, 0),
          0
        ) as net_due
      FROM customers c
      LEFT JOIN invoices i ON c.id = i.customer_id AND i.deleted_at IS NULL
      WHERE c.id = ? AND c.deleted_at IS NULL
      GROUP BY c.id
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(customerId);
  }

  // updateCreditUsed method removed - credit fields no longer exist in customer structure
}

export default CustomerRepository;
