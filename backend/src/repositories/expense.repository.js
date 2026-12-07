import { BaseRepository } from './base.repository.js';

export class ExpenseRepository extends BaseRepository {
  constructor() {
    super('expenses');
  }

  countAll(options = {}) {
    const { startDate, endDate } = options;
    let query = `SELECT COUNT(*) as count FROM expenses WHERE deleted_at IS NULL`;
    const params = [];

    if (startDate) {
      query += ` AND expense_date >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND expense_date <= ?`;
      params.push(endDate);
    }

    const stmt = this.db.prepare(query);
    return stmt.get(...params);
  }

  getStats() {
    const query = `
      SELECT
        COALESCE(SUM(amount), 0) as totalExpenses,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approvedCount,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
        COUNT(*) as totalCount
      FROM expenses
      WHERE deleted_at IS NULL
    `;

    const stmt = this.db.prepare(query);
    return stmt.get();
  }

  findByNumber(expenseNumber) {
    const query = 'SELECT * FROM expenses WHERE expense_number = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return stmt.get(expenseNumber);
  }

  findByCategory(category, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM expenses 
      WHERE category = ? AND deleted_at IS NULL 
      ORDER BY expense_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(category, limit, offset);
  }

  findByStatus(status, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM expenses 
      WHERE status = ? AND deleted_at IS NULL 
      ORDER BY expense_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(status, limit, offset);
  }

  findPending(options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM expenses 
      WHERE status = 'pending' AND approved = 0 AND deleted_at IS NULL 
      ORDER BY expense_date DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(limit, offset);
  }

  getDailyExpenses(date) {
    const query = `
      SELECT 
        DATE(e.expense_date) as date,
        e.category,
        COUNT(*) as expense_count,
        SUM(e.amount) as total_amount
      FROM expenses e
      WHERE DATE(e.expense_date) = ? AND e.status = 'approved' AND e.deleted_at IS NULL
      GROUP BY DATE(e.expense_date), e.category
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(date);
  }

  getMonthlyExpenses(year, month) {
    const query = `
      SELECT 
        strftime('%Y-%m', e.expense_date) as month,
        e.category,
        COUNT(*) as expense_count,
        SUM(e.amount) as total_amount
      FROM expenses e
      WHERE strftime('%Y', e.expense_date) = ? 
        AND strftime('%m', e.expense_date) = ?
        AND e.status = 'approved' 
        AND e.deleted_at IS NULL
      GROUP BY strftime('%Y-%m', e.expense_date), e.category
      ORDER BY total_amount DESC
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(year, month);
  }

  getExpensesByCategory(startDate, endDate) {
    const query = `
      SELECT 
        e.category,
        COUNT(*) as expense_count,
        SUM(e.amount) as total_amount
      FROM expenses e
      WHERE DATE(e.expense_date) BETWEEN ? AND ?
        AND e.status = 'approved' 
        AND e.deleted_at IS NULL
      GROUP BY e.category
      ORDER BY total_amount DESC
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(startDate, endDate);
  }

  async updateStatus(expenseId, status) {
    const query = `
      UPDATE expenses 
      SET status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    const stmt = this.db.prepare(query);
    await stmt.run(status, expenseId);
    
    // Return the updated expense
    return await this.findById(expenseId);
  }

  async approve(expenseId, userId) {
    const query = `
      UPDATE expenses 
      SET approved = 1, status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    const stmt = this.db.prepare(query);
    await stmt.run(userId, expenseId);
  }

  async reject(expenseId) {
    const query = `
      UPDATE expenses 
      SET status = 'rejected', updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    const stmt = this.db.prepare(query);
    await stmt.run(expenseId);
  }

  getTotalExpenses(startDate, endDate) {
    const query = `
      SELECT SUM(amount) as total_amount
      FROM expenses 
      WHERE DATE(expense_date) BETWEEN ? AND ?
        AND status = 'approved' 
        AND deleted_at IS NULL
    `;
    const stmt = this.db.prepare(query);
    return stmt.get(startDate, endDate);
  }
}

export default ExpenseRepository;
