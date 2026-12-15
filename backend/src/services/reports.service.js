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
    // which understates what they've actually paid in. Manual ledger_debits/
    // ledger_credits (customer_ledger_entries) fold in the same way: a debit
    // behaves like an extra invoice (increases what's owed), a credit like an
    // extra payment (decreases it) - for corrections/write-offs that aren't a
    // real invoice or payment.
    const query = `
      SELECT
        c.id,
        c.name,
        COALESCE(SUM(i.total_amount), 0) as total_invoiced,
        COALESCE(SUM(i.amount_paid), 0) as payments_received,
        COALESCE(c.advance_balance, 0) as advance_balance,
        COALESCE((
          SELECT SUM(amount) FROM customer_ledger_entries
          WHERE customer_id = c.id AND entry_type = 'debit' AND deleted_at IS NULL
            AND (? IS NULL OR DATE(entry_date) >= ?)
            AND (? IS NULL OR DATE(entry_date) <= ?)
        ), 0) as ledger_debits,
        COALESCE((
          SELECT SUM(amount) FROM customer_ledger_entries
          WHERE customer_id = c.id AND entry_type = 'credit' AND deleted_at IS NULL
            AND (? IS NULL OR DATE(entry_date) >= ?)
            AND (? IS NULL OR DATE(entry_date) <= ?)
        ), 0) as ledger_credits,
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
    const rows = await stmt.all(
      range.startDate, range.startDate, range.endDate, range.endDate,
      range.startDate, range.startDate, range.endDate, range.endDate,
      range.startDate, range.startDate, range.endDate, range.endDate
    );

    return rows.map((r) => ({
      ...r,
      balance: Number(r.balance) + Number(r.ledger_debits) - Number(r.ledger_credits)
    }));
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

  // Mirrors getCustomerLedger: computed, not stored. "balance" nets purchases
  // (material_purchases) and outsourced processing charges (both debits, what
  // the partner is owed) against vendor_payments (credit) and opening_balance.
  // Separate scalar subqueries (not JOINs) because a partner has two
  // independent one-to-many relations here - a direct JOIN of both would
  // fan out and double-count.
  async getVendorLedger(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const query = `
      SELECT
        p.id,
        p.name,
        p.partner_type,
        COALESCE(p.opening_balance, 0) as opening_balance,
        COALESCE((
          SELECT SUM(mp.total_amount) FROM material_purchases mp
          WHERE mp.partner_id = p.id AND mp.deleted_at IS NULL
            AND (? IS NULL OR DATE(mp.purchase_date) >= ?)
            AND (? IS NULL OR DATE(mp.purchase_date) <= ?)
        ), 0) as total_purchases,
        COALESCE((
          SELECT SUM(ot.processing_charges) FROM outsourced_transactions ot
          WHERE ot.partner_id = p.id AND ot.deleted_at IS NULL
            AND (? IS NULL OR DATE(ot.date_sent) >= ?)
            AND (? IS NULL OR DATE(ot.date_sent) <= ?)
        ), 0) as total_outsourced_charges,
        COALESCE((
          SELECT SUM(vp.amount) FROM vendor_payments vp
          WHERE vp.partner_id = p.id AND vp.deleted_at IS NULL
            AND (? IS NULL OR DATE(vp.payment_date) >= ?)
            AND (? IS NULL OR DATE(vp.payment_date) <= ?)
        ), 0) as total_payments
      FROM partners p
      WHERE p.deleted_at IS NULL
      ORDER BY p.name ASC
    `;

    const params = [
      range.startDate, range.startDate, range.endDate, range.endDate,
      range.startDate, range.startDate, range.endDate, range.endDate,
      range.startDate, range.startDate, range.endDate, range.endDate
    ];

    const rows = await this.db.prepare(query).all(...params);
    return rows.map((r) => ({
      ...r,
      balance: Number(r.opening_balance) + Number(r.total_purchases) + Number(r.total_outsourced_charges) - Number(r.total_payments)
    }));
  }

  // Job-wise costing (BRD Section 8): rolls up material, outsourced and
  // per-operation cost against the job's linked invoice for a margin figure.
  // Wastage is not a separate line - it's already inside quantity_used, so
  // adding it again would double-count.
  async getJobCosting(jobId) {
    const job = await this.db.prepare(`
      SELECT j.*, c.name as customer_name, c.business_name as customer_business_name,
        i.invoice_number, i.total_amount as invoice_total_amount
      FROM jobs j
      LEFT JOIN customers c ON c.id = j.customer_id
      LEFT JOIN invoices i ON i.id = j.invoice_id
      WHERE j.id = ? AND j.deleted_at IS NULL
    `).get(jobId);

    if (!job) {
      return null;
    }

    const materialLines = await this.db.prepare(`
      SELECT
        m.name as material_name,
        m.unit,
        (mc.quantity_used - mc.quantity_returned) as net_quantity,
        COALESCE(mp.rate, (
          SELECT rate FROM material_purchases
          WHERE material_id = mc.material_id AND deleted_at IS NULL
          ORDER BY purchase_date DESC LIMIT 1
        ), 0) as rate_used
      FROM material_consumption mc
      JOIN materials m ON m.id = mc.material_id
      LEFT JOIN material_purchases mp ON mp.id = mc.purchase_id
      WHERE mc.job_id = ? AND mc.deleted_at IS NULL
    `).all(jobId);

    const materialCost = materialLines.reduce((sum, l) => sum + Number(l.net_quantity) * Number(l.rate_used), 0);

    const outsourcedRow = await this.db.prepare(`
      SELECT COALESCE(SUM(processing_charges), 0) as total
      FROM outsourced_transactions
      WHERE job_id = ? AND deleted_at IS NULL
    `).get(jobId);
    const outsourcedCharges = Number(outsourcedRow?.total || 0);

    // Use the snapshot taken when each operation was logged (migration 016),
    // not the live operations table, so a later edit to the master
    // Operation's rate never changes a past job's cost.
    const operationLines = await this.db.prepare(`
      SELECT
        COALESCE(jo.operation_name_snapshot, o.name) as operation_name,
        jo.quantity_processed,
        COALESCE(jo.cost_rate_snapshot, o.cost_rate) as cost_rate
      FROM job_operations jo
      JOIN operations o ON o.id = jo.operation_id
      WHERE jo.job_id = ? AND jo.deleted_at IS NULL
    `).all(jobId);
    const operationCost = operationLines.reduce((sum, l) => sum + Number(l.quantity_processed) * Number(l.cost_rate), 0);

    const totalCost = materialCost + outsourcedCharges + operationCost;
    const salePrice = job.invoice_total_amount != null ? Number(job.invoice_total_amount) : null;

    return {
      job_id: job.id,
      job_number: job.job_number,
      customer_name: job.customer_business_name || job.customer_name,
      invoice_number: job.invoice_number || null,
      material_lines: materialLines.map((l) => ({
        material_name: l.material_name,
        unit: l.unit,
        net_quantity: Number(l.net_quantity),
        rate_used: Number(l.rate_used),
        cost: Number(l.net_quantity) * Number(l.rate_used)
      })),
      material_cost: materialCost,
      outsourced_charges: outsourcedCharges,
      operation_lines: operationLines.map((l) => ({
        operation_name: l.operation_name,
        quantity_processed: Number(l.quantity_processed),
        cost_rate: Number(l.cost_rate),
        cost: Number(l.quantity_processed) * Number(l.cost_rate)
      })),
      operation_cost: operationCost,
      total_cost: totalCost,
      sale_price: salePrice,
      margin: salePrice != null ? salePrice - totalCost : null
    };
  }

  // Phase E dashboard additions: job/machine production stats, wastage, and
  // job-wise costing ranked best/worst. Everything here is read-only
  // aggregation - no new tables, built on top of Phase B/C/D's existing data.
  async getJobStats() {
    const rows = await this.db.prepare(`
      SELECT status, COUNT(*) as count
      FROM jobs
      WHERE deleted_at IS NULL
      GROUP BY status
    `).all();

    const stats = { pending: 0, in_progress: 0, done: 0, on_hold: 0, cancelled: 0 };
    for (const r of rows) {
      if (r.status in stats) stats[r.status] = Number(r.count);
    }
    stats.total = rows.reduce((sum, r) => sum + Number(r.count), 0);
    return stats;
  }

  async getMachineProduction(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    return this.db.prepare(`
      SELECT
        m.id as machine_id,
        m.name as machine_name,
        COUNT(jo.id) as operations_count,
        COALESCE(SUM(jo.quantity_processed), 0) as total_processed,
        COALESCE(SUM(jo.rejected_quantity), 0) as total_rejected,
        COALESCE(SUM(jo.wastage_quantity), 0) as total_wastage
      FROM machines m
      LEFT JOIN job_operations jo
        ON jo.machine_id = m.id
        AND jo.deleted_at IS NULL
        AND (? IS NULL OR DATE(jo.operation_date) >= ?)
        AND (? IS NULL OR DATE(jo.operation_date) <= ?)
      WHERE m.deleted_at IS NULL
      GROUP BY m.id
      ORDER BY total_processed DESC
    `).all(range.startDate, range.startDate, range.endDate, range.endDate);
  }

  async getWastageReport(startDate, endDate) {
    const range = this.resolveDateRange(startDate, endDate);

    const byOperation = await this.db.prepare(`
      SELECT
        o.name as operation_name,
        COUNT(jo.id) as entries,
        COALESCE(SUM(jo.quantity_processed), 0) as total_processed,
        COALESCE(SUM(jo.wastage_quantity), 0) as total_wastage
      FROM job_operations jo
      JOIN operations o ON o.id = jo.operation_id
      WHERE jo.deleted_at IS NULL
        AND (? IS NULL OR DATE(jo.operation_date) >= ?)
        AND (? IS NULL OR DATE(jo.operation_date) <= ?)
      GROUP BY o.id
      ORDER BY total_wastage DESC
    `).all(range.startDate, range.startDate, range.endDate, range.endDate);

    const totalsRow = await this.db.prepare(`
      SELECT
        COALESCE(SUM(quantity_processed), 0) as total_processed,
        COALESCE(SUM(wastage_quantity), 0) as total_wastage,
        COALESCE(SUM(rejected_quantity), 0) as total_rejected
      FROM job_operations
      WHERE deleted_at IS NULL
        AND (? IS NULL OR DATE(operation_date) >= ?)
        AND (? IS NULL OR DATE(operation_date) <= ?)
    `).get(range.startDate, range.startDate, range.endDate, range.endDate);

    return {
      total_processed: Number(totalsRow?.total_processed || 0),
      total_wastage: Number(totalsRow?.total_wastage || 0),
      total_rejected: Number(totalsRow?.total_rejected || 0),
      by_operation: byOperation.map((r) => ({
        operation_name: r.operation_name,
        entries: Number(r.entries),
        total_processed: Number(r.total_processed),
        total_wastage: Number(r.total_wastage)
      }))
    };
  }

  // Job-wise costing, ranked - reuses getJobCosting per job rather than
  // duplicating its cost rollup logic, since BRD only asks for a top/bottom
  // view (small N), not a report over every job ever created.
  async getJobCostingRanked(limit = 5) {
    const jobs = await this.db.prepare(`
      SELECT j.id
      FROM jobs j
      WHERE j.deleted_at IS NULL AND j.invoice_id IS NOT NULL
      ORDER BY j.id DESC
      LIMIT 200
    `).all();

    const costed = [];
    for (const { id } of jobs) {
      const costing = await this.getJobCosting(id);
      if (costing && costing.margin != null) {
        costed.push(costing);
      }
    }

    costed.sort((a, b) => b.margin - a.margin);

    return {
      top: costed.slice(0, limit),
      bottom: costed.slice(-limit).reverse()
    };
  }
}

export default ReportsService;
