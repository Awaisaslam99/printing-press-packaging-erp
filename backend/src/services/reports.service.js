import { getDatabase } from '../config/database.js';
import { ValidationError } from '../utils/errors.js';

export class ReportsService {
  constructor() {
    this.db = getDatabase();
  }

  normalizeDate(value, fieldName) {
    if (!value) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new ValidationError(`Invalid ${fieldName}. Expected YYYY-MM-DD`);
    }
    return value;
  }

  resolveDateRange(startDate, endDate) {
    const start = this.normalizeDate(startDate, 'startDate');
    const end = this.normalizeDate(endDate, 'endDate');

    // If no dates are provided, return nulls to indicate "no date filter".
    if (!start && !end) {
      return { startDate: null, endDate: null };
    }

    // If only one side is provided, auto-complete the range.
    if (start && !end) {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      return { startDate: start, endDate: `${yyyy}-${mm}-${dd}` };
    }
    if (!start && end) {
      return { startDate: '1970-01-01', endDate: end };
    }

    if (start > end) {
      throw new ValidationError('startDate must be <= endDate');
    }

    return { startDate: start, endDate: end };
  }

  async getCustomerLedger(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    // "balance" nets out the customer's unapplied advance_balance - without
    // it, a customer who overpaid and is sitting on unapplied credit shows
    // the exact same outstanding balance as one who never paid that extra,
    // which understates what they've actually paid in.
    const query = `
      SELECT
        c.id,
        c.name,
        COALESCE(SUM(i.total_amount), 0) as total_invoiced,
        COALESCE(SUM(i.amount_paid), 0) as payments_received,
        COALESCE(c.advance_balance, 0) as advance_balance,
        COALESCE(SUM(i.total_amount - i.amount_paid), 0) - COALESCE(c.advance_balance, 0) as balance
      FROM customers c
      LEFT JOIN invoices i
        ON i.customer_id = c.id
        AND i.deleted_at IS NULL
        AND i.status != 'cancelled'
        AND (? IS NULL OR DATE(i.invoice_date) >= ?)
        AND (? IS NULL OR DATE(i.invoice_date) <= ?)
      WHERE c.deleted_at IS NULL
      GROUP BY c.id
      ORDER BY c.name ASC
    `;

    const stmt = this.db.prepare(query);
    return stmt.all(range.startDate, range.startDate, range.endDate, range.endDate);
  }

  async getInvoiceSummary(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const query = `
      SELECT
        i.invoice_number,
        c.name as customer_name,
        i.invoice_date,
        i.total_amount,
        COALESCE(i.payment_status, i.status) as status
      FROM invoices i
      LEFT JOIN customers c ON c.id = i.customer_id
      WHERE i.deleted_at IS NULL
        AND i.status != 'cancelled'
        AND (? IS NULL OR DATE(i.invoice_date) >= ?)
        AND (? IS NULL OR DATE(i.invoice_date) <= ?)
      ORDER BY DATE(i.invoice_date) DESC, i.id DESC
    `;

    const stmt = this.db.prepare(query);
    return stmt.all(range.startDate, range.startDate, range.endDate, range.endDate);
  }

  async getPaymentsReport(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const paymentDateExpr = `
      CASE
        WHEN p.payment_date IS NULL THEN NULL
        WHEN typeof(p.payment_date) IN ('integer', 'real') THEN date(CASE WHEN p.payment_date > 100000000000 THEN p.payment_date / 1000 ELSE p.payment_date END, 'unixepoch', 'localtime')
        WHEN trim(p.payment_date) GLOB '[0-9]*' AND trim(p.payment_date) != '' THEN date(
          CASE
            WHEN CAST(p.payment_date AS INTEGER) > 100000000000 THEN CAST(p.payment_date AS INTEGER) / 1000
            ELSE CAST(p.payment_date AS INTEGER)
          END,
          'unixepoch',
          'localtime'
        )
        ELSE substr(p.payment_date, 1, 10)
      END
    `;

    const query = `
      WITH payments_norm AS (
        SELECT
          ${paymentDateExpr} as payment_date,
          c.name as customer,
          p.amount,
          p.payment_method as method,
          p.id as _id
        FROM payments p
        LEFT JOIN customers c ON c.id = p.customer_id
        WHERE p.deleted_at IS NULL
      )
      SELECT payment_date, customer, amount, method
      FROM payments_norm
      WHERE (? IS NULL OR payment_date >= ?)
        AND (? IS NULL OR payment_date <= ?)
      ORDER BY payment_date DESC, _id DESC
    `;

    const stmt = this.db.prepare(query);
    return stmt.all(range.startDate, range.startDate, range.endDate, range.endDate);
  }

  async getExpensesReport(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const expenseDateExpr = `
      CASE
        WHEN e.expense_date IS NULL THEN NULL
        WHEN typeof(e.expense_date) IN ('integer', 'real') THEN date(CASE WHEN e.expense_date > 100000000000 THEN e.expense_date / 1000 ELSE e.expense_date END, 'unixepoch', 'localtime')
        WHEN trim(e.expense_date) GLOB '[0-9]*' AND trim(e.expense_date) != '' THEN date(
          CASE
            WHEN CAST(e.expense_date AS INTEGER) > 100000000000 THEN CAST(e.expense_date AS INTEGER) / 1000
            ELSE CAST(e.expense_date AS INTEGER)
          END,
          'unixepoch',
          'localtime'
        )
        ELSE substr(e.expense_date, 1, 10)
      END
    `;

    const query = `
      WITH expenses_norm AS (
        SELECT
          e.category,
          e.description,
          e.amount,
          ${expenseDateExpr} as date,
          e.id as _id
        FROM expenses e
        WHERE e.deleted_at IS NULL
      )
      SELECT category, description, amount, date
      FROM expenses_norm
      WHERE (? IS NULL OR date >= ?)
        AND (? IS NULL OR date <= ?)
      ORDER BY date DESC, _id DESC
    `;

    const stmt = this.db.prepare(query);
    return stmt.all(range.startDate, range.startDate, range.endDate, range.endDate);
  }

  async getProfitLoss(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const salesQuery = `
      SELECT COALESCE(SUM(i.total_amount), 0) as total_sales
      FROM invoices i
      WHERE i.deleted_at IS NULL
        AND i.status != 'cancelled'
        AND (? IS NULL OR DATE(i.invoice_date) >= ?)
        AND (? IS NULL OR DATE(i.invoice_date) <= ?)
    `;

    // total_sales (above) is accrual - it counts an invoice the moment it's
    // raised, paid or not. Expenses are recorded on a cash basis. Mixing the
    // two for net_profit overstates profit whenever a lot of invoiced
    // revenue hasn't actually been collected yet, so net_profit is computed
    // from money actually received (payments), not from invoiced totals.
    const paymentsQuery = `
      SELECT COALESCE(SUM(p.amount), 0) as total_payments_received
      FROM payments p
      WHERE p.deleted_at IS NULL
        AND p.status = 'completed'
        AND (? IS NULL OR DATE(p.payment_date) >= ?)
        AND (? IS NULL OR DATE(p.payment_date) <= ?)
    `;

    const expenseQuery = `
      SELECT COALESCE(SUM(e.amount), 0) as total_expenses
      FROM expenses e
      WHERE e.deleted_at IS NULL
        AND (? IS NULL OR DATE(e.expense_date) >= ?)
        AND (? IS NULL OR DATE(e.expense_date) <= ?)
    `;

    const totalSalesRow = await this.db.prepare(salesQuery).get(range.startDate, range.startDate, range.endDate, range.endDate);
    const totalPaymentsRow = await this.db.prepare(paymentsQuery).get(range.startDate, range.startDate, range.endDate, range.endDate);
    const totalExpensesRow = await this.db.prepare(expenseQuery).get(range.startDate, range.startDate, range.endDate, range.endDate);

    const totalSales = Number(totalSalesRow?.total_sales || 0);
    const totalPaymentsReceived = Number(totalPaymentsRow?.total_payments_received || 0);
    const totalExpenses = Number(totalExpensesRow?.total_expenses || 0);

    return {
      total_sales: totalSales,
      total_payments_received: totalPaymentsReceived,
      total_expenses: totalExpenses,
      net_profit: totalPaymentsReceived - totalExpenses
    };
  }

  async getSummaryReport(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const query = `
      SELECT
        date as period,
        SUM(sales) as sales,
        SUM(expenses) as expenses,
        (SUM(sales) - SUM(expenses)) as net
      FROM (
        SELECT
          DATE(i.invoice_date) as date,
          COALESCE(SUM(i.total_amount), 0) as sales,
          0 as expenses
        FROM invoices i
        WHERE i.deleted_at IS NULL
          AND i.status != 'cancelled'
          AND (? IS NULL OR DATE(i.invoice_date) >= ?)
          AND (? IS NULL OR DATE(i.invoice_date) <= ?)
        GROUP BY DATE(i.invoice_date)

        UNION ALL

        SELECT
          DATE(e.expense_date) as date,
          0 as sales,
          COALESCE(SUM(e.amount), 0) as expenses
        FROM expenses e
        WHERE e.deleted_at IS NULL
          AND (? IS NULL OR DATE(e.expense_date) >= ?)
          AND (? IS NULL OR DATE(e.expense_date) <= ?)
        GROUP BY DATE(e.expense_date)
      ) t
      GROUP BY date
      ORDER BY date ASC
    `;

    const stmt = this.db.prepare(query);
    return stmt.all(
      range.startDate,
      range.startDate,
      range.endDate,
      range.endDate,
      range.startDate,
      range.startDate,
      range.endDate,
      range.endDate
    );
  }

  async getCustomersReport() {
    const query = `
      SELECT
        c.id,
        c.customer_code,
        c.name,
        c.mobile,
        c.status,
        c.created_at
      FROM customers c
      WHERE c.deleted_at IS NULL
      ORDER BY c.name ASC
    `;

    return this.db.prepare(query).all();
  }

  async getOutstandingInvoices() {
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
        i.payment_status
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      WHERE i.deleted_at IS NULL
        AND i.status != 'cancelled'
        AND COALESCE(i.payment_status, 'unpaid') != 'paid'
      ORDER BY DATE(i.due_date) ASC
    `;

    return this.db.prepare(query).all();
  }

  async getDashboardMetrics(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const customersRow = await this.db
      .prepare("SELECT COUNT(*) as count FROM customers WHERE deleted_at IS NULL")
      .get();

    // Build invoice query with optional date filtering
    let invoiceQuery = `
      SELECT
        COUNT(*) as invoice_count,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(amount_due), 0) as total_due
      FROM invoices
      WHERE deleted_at IS NULL
        AND status != 'cancelled'
    `;
    
    let invoiceParams = [];
    if (range.startDate && range.endDate) {
      invoiceQuery += " AND DATE(invoice_date) BETWEEN ? AND ?";
      invoiceParams = [range.startDate, range.endDate];
    }

    const invoicesRow = await this.db.prepare(invoiceQuery).get(...invoiceParams);

    // Build payments query with optional date filtering
    let paymentQuery = `
      SELECT
        COUNT(*) as payment_count,
        COALESCE(SUM(amount), 0) as total_payments
      FROM payments
      WHERE deleted_at IS NULL
        AND status = 'completed'
    `;
    
    let paymentParams = [];
    if (range.startDate && range.endDate) {
      paymentQuery += " AND DATE(payment_date) BETWEEN ? AND ?";
      paymentParams = [range.startDate, range.endDate];
    }

    const paymentsRow = await this.db.prepare(paymentQuery).get(...paymentParams);

    // Build expenses query with optional date filtering
    let expenseQuery = `
      SELECT
        COUNT(*) as expense_count,
        COALESCE(SUM(amount), 0) as total_expenses
      FROM expenses
      WHERE deleted_at IS NULL
        AND status = 'approved'
    `;
    
    let expenseParams = [];
    if (range.startDate && range.endDate) {
      expenseQuery += " AND DATE(expense_date) BETWEEN ? AND ?";
      expenseParams = [range.startDate, range.endDate];
    }

    const expensesRow = await this.db.prepare(expenseQuery).get(...expenseParams);

    return {
      range,
      customers: Number(customersRow?.count || 0),
      invoices: Number(invoicesRow?.invoice_count || 0),
      payments: Number(paymentsRow?.payment_count || 0),
      expenses: Number(expensesRow?.expense_count || 0),
      total_sales: Number(invoicesRow?.total_sales || 0),
      total_due: Number(invoicesRow?.total_due || 0),
      total_payments: Number(paymentsRow?.total_payments || 0),
      total_expenses: Number(expensesRow?.total_expenses || 0)
    };
  }
}

export default ReportsService;
