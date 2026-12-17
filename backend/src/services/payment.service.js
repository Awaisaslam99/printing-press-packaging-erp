import { PaymentRepository } from '../repositories/payment.repository.js';
import { InvoiceRepository } from '../repositories/invoice.repository.js';
import { CustomerRepository } from '../repositories/customer.repository.js';
import { getDatabase } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class PaymentService {
  constructor() {
    this.db = getDatabase();
    this.paymentRepository = new PaymentRepository();
    this.invoiceRepository = new InvoiceRepository();
    this.customerRepository = new CustomerRepository();
  }

  async recordPayment(data, userId) {
    let transactionStarted = false;
    try {
      // Validate input data
      if (!data || typeof data !== 'object') {
        throw new ValidationError('Invalid payment data');
      }

      if (!data.customer_id || !data.amount || !data.payment_date) {
        throw new ValidationError('Missing required payment fields');
      }

      // Check database connection
      if (!this.db) {
        throw new Error('Database connection not available');
      }

      const customer = await this.customerRepository.findById(data.customer_id);
      if (!customer) {
        throw new NotFoundError('Customer');
      }

      if (Number(data.amount) <= 0) {
        throw new ValidationError('Payment amount must be greater than zero');
      }

      // Start transaction with error handling
      try {
        await this.db.exec('BEGIN IMMEDIATE;');
        transactionStarted = true;
      } catch (transError) {
        logger.error('Failed to start transaction:', transError);
        throw new Error('Failed to start database transaction');
      }

      try {
        const amount = Number(data.amount);
        const referenceNumber = data.reference_number && data.reference_number.trim() ? data.reference_number.trim() : null;

        // Item 37: guard against an accidental double-submit (double-click,
        // a retried request) posting the same payment twice. This runs
        // after BEGIN IMMEDIATE, which already holds SQLite's write lock,
        // so a second concurrent request can't slip its own duplicate in
        // between this check and the INSERT below.
        const duplicate = await this.db.prepare(`
          SELECT id FROM payments
          WHERE customer_id = ? AND amount = ? AND payment_date = ? AND payment_method = ?
            AND reference_number IS ?
            AND invoice_id IS ?
            AND deleted_at IS NULL
            AND created_at >= datetime('now', '-30 seconds')
        `).get(data.customer_id, amount, data.payment_date, data.payment_method, referenceNumber, data.invoice_id || null);
        if (duplicate) {
          throw new ValidationError('This looks like a duplicate of a payment just recorded for this customer - check Payment History before resubmitting.');
        }

        const paymentNumber = await this.generatePaymentNumber(data.payment_date);

        // A payment is ONE ledger entry, never auto-split across invoices.
        // It is allocated to a single invoice only when the caller explicitly
        // selects one; otherwise it is an unallocated receipt against the
        // customer (advance balance).
        let targetInvoice = null;
        if (data.invoice_id) {
          targetInvoice = await this.db.prepare(
            `SELECT * FROM invoices WHERE id = ? AND customer_id = ? AND deleted_at IS NULL`
          ).get(data.invoice_id, data.customer_id);

          if (!targetInvoice) {
            throw new ValidationError('Selected invoice was not found for this customer');
          }
        }

        const paymentData = {
          payment_number: paymentNumber,
          invoice_id: targetInvoice ? targetInvoice.id : null,
          customer_id: data.customer_id,
          amount,
          payment_date: data.payment_date,
          payment_method: data.payment_method,
          reference_number: referenceNumber,
          notes: data.notes && data.notes.trim() ? data.notes.trim() : null,
          status: 'completed',
          reconciled: 0,
          created_by: userId
        };

        const payment = await this.paymentRepository.create(paymentData);

        // Applies part of this payment to one invoice, keeping the invoice's
        // own paid/due/status fields and the payment_allocations audit trail
        // (used to reverse this precisely on delete) in the same transaction.
        const allocateToInvoice = async (invoice, amountToApply) => {
          const newAmountPaid = Number(invoice.amount_paid || 0) + amountToApply;
          const newAmountDue = Math.max(Number(invoice.total_amount || 0) - newAmountPaid, 0);
          const newPaymentStatus = newAmountDue <= 0 ? 'paid' : 'partially_paid';
          const newStatus = newAmountDue <= 0 ? 'paid' : invoice.status;

          await this.db.prepare(`
            UPDATE invoices
            SET amount_paid = ?, amount_due = ?, payment_status = ?,
                status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(newAmountPaid, newAmountDue, newPaymentStatus, newStatus, invoice.id);

          await this.db.prepare(
            `INSERT INTO payment_allocations (payment_id, invoice_id, amount) VALUES (?, ?, ?)`
          ).run(payment.id, invoice.id, amountToApply);

          logger.info(`Updated invoice ${invoice.id}: paid=${newAmountPaid}, due=${newAmountDue}, status=${newStatus}`);
        };

        // BRD Section 4 (mandatory payment rule): a payment is ONE ledger
        // entry and must never be auto-split across invoices. Allocation to
        // an invoice only happens when the caller explicitly selects one;
        // any amount not allocated to that one chosen invoice is an
        // unallocated receipt against the customer (advance balance) -
        // never silently distributed across the customer's other invoices.
        let remaining = amount;

        if (targetInvoice) {
          const invoiceDue = Number(targetInvoice.amount_due || 0);
          const amountApplied = Math.min(remaining, invoiceDue);
          if (amountApplied > 0) {
            await allocateToInvoice(targetInvoice, amountApplied);
            remaining -= amountApplied;
          }
        }

        if (remaining > 0) {
          await this.db.prepare(
            `UPDATE customers SET advance_balance = advance_balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
          ).run(remaining, data.customer_id);
          logger.info(`Payment ${paymentNumber}: ${remaining} recorded as unallocated advance balance for customer ${data.customer_id}`);
        }

        // Commit transaction
        try {
          await this.db.exec('COMMIT;');
        } catch (commitError) {
          logger.error('Failed to commit transaction:', commitError);
          throw new Error('Failed to commit payment transaction');
        }

        logger.info(`Recorded payment ${paymentNumber} for customer ${data.customer_id}`);

        return this.formatPayment(payment);
      } catch (error) {
        if (transactionStarted) {
          try {
            await this.db.exec('ROLLBACK;');
            logger.info('Transaction rolled back due to error');
          } catch (rollbackError) {}
        }
        throw error;
      }
    } catch (error) {
      logger.error('Failed to record payment:', error);
      throw error;
    }
  }

  async getPayment(paymentId) {
    try {
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        throw new NotFoundError('Payment');
      }

      return this.formatPayment(payment);
    } catch (error) {
      logger.error('Failed to get payment:', error);
      throw error;
    }
  }

  async getAllPayments(options = {}) {
    try {
      // Default sorting by payment_date in descending order (newest first)
      const sortedOptions = {
        ...options,
        orderBy: 'payment_date',
        orderDir: 'DESC'
      };
      
      // Add date range filtering if provided
      if (options.startDate || options.endDate) {
        const dateConditions = [];
        if (options.startDate) {
          dateConditions.push('payment_date >= ?');
        }
        if (options.endDate) {
          dateConditions.push('payment_date <= ?');
        }
        
        if (dateConditions.length > 0) {
          sortedOptions.where = {
            ...sortedOptions.where,
            [dateConditions.join(' AND ')]: options.startDate && options.endDate 
              ? [options.startDate, options.endDate]
              : options.startDate 
                ? [options.startDate]
                : [options.endDate]
          };
        }
      }
      
      const payments = await this.paymentRepository.findAll(sortedOptions);
      return payments.map(p => this.formatPayment(p));
    } catch (error) {
      logger.error('Failed to get payments:', error);
      throw error;
    }
  }

  async getPaymentsByInvoice(invoiceId, options = {}) {
    try {
      const payments = await this.paymentRepository.findByInvoice(invoiceId, options);
      return payments.map(p => this.formatPayment(p));
    } catch (error) {
      logger.error('Failed to get invoice payments:', error);
      throw error;
    }
  }

  async getPaymentsByCustomer(customerId, options = {}) {
    try {
      console.log(`Getting payments for customer ID: ${customerId}`);
      
      // First try by customer_id
      const payments = await this.paymentRepository.findByCustomer(customerId, options);
      console.log(`Found ${payments.length} payments by customer_id`);
      
      // If no payments found, get customer details and try by name
      if (!payments || payments.length === 0) {
        console.log('No payments found by customer_id, checking customer details...');
        
        const customer = await this.customerRepository.findById(customerId);
        console.log('Customer details:', customer);
        
        if (customer) {
          // Try by customer name
          if (customer.name) {
            console.log(`Trying to find payments by customer name: "${customer.name}"`);
            const paymentsByName = await this.paymentRepository.findByCustomerName(customer.name, options);
            console.log(`Found ${paymentsByName.length} payments by customer name`);
            
            if (paymentsByName && paymentsByName.length > 0) {
              return paymentsByName.map(p => this.formatPayment(p));
            }
          }
          
          // For walk-through customers, also try business_name if available
          if (customer.customer_type === 'walk-through' && customer.business_name) {
            console.log(`Trying to find payments by business name: "${customer.business_name}"`);
            const paymentsByBusinessName = await this.paymentRepository.findByCustomerName(customer.business_name, options);
            console.log(`Found ${paymentsByBusinessName.length} payments by business name`);
            
            if (paymentsByBusinessName && paymentsByBusinessName.length > 0) {
              return paymentsByBusinessName.map(p => this.formatPayment(p));
            }
          }
        }
      }
      
      // Format and return payments found by customer_id
      if (payments && Array.isArray(payments)) {
        return payments.map(p => this.formatPayment(p));
      }
      
      // Return empty array if no payments found
      console.log('No payments found, returning empty array');
      return [];
    } catch (error) {
      console.error('Failed to get customer payments:', error);
      logger.error('Failed to get customer payments:', error);
      throw error;
    }
  }

  async updatePayment(paymentId, data) {
    try {
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        throw new NotFoundError('Payment');
      }

      if (payment.status !== 'pending') {
        throw new ValidationError('Can only edit pending payments');
      }

      const updated = await this.paymentRepository.update(paymentId, data);
      logger.info(`Payment updated: ${paymentId}`);
      return this.formatPayment(updated);
    } catch (error) {
      logger.error('Failed to update payment:', error);
      throw error;
    }
  }

  async deletePayment(paymentId) {
    let transactionStarted = false;
    try {
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        throw new NotFoundError('Payment');
      }

      await this.db.exec('BEGIN IMMEDIATE;');
      transactionStarted = true;

      // Deleting a payment must reverse what it did - otherwise the invoice
      // (or the customer's advance balance) keeps showing money as received
      // that no longer has a payment record behind it. Item 37: this now
      // reverses every invoice a payment actually settled (payment_allocations),
      // not just a single invoice_id.
      const amount = Number(payment.amount || 0);

      const allocations = await this.db.prepare('SELECT * FROM payment_allocations WHERE payment_id = ?').all(paymentId);
      let allocatedTotal = 0;

      const reverseInvoiceAllocation = async (invoiceId, allocAmount) => {
        const invoice = await this.db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
        if (!invoice) return;
        const newAmountPaid = Math.max(Number(invoice.amount_paid || 0) - allocAmount, 0);
        const newAmountDue = Math.max(Number(invoice.total_amount || 0) - newAmountPaid, 0);
        const newPaymentStatus = newAmountDue <= 0 ? 'paid' : (newAmountPaid > 0 ? 'partially_paid' : 'unpaid');
        const newStatus = newPaymentStatus === 'paid' ? 'paid' : (invoice.status === 'paid' ? 'draft' : invoice.status);

        await this.db.prepare(`
          UPDATE invoices
          SET amount_paid = ?, amount_due = ?, payment_status = ?, status = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(newAmountPaid, newAmountDue, newPaymentStatus, newStatus, invoice.id);

        logger.info(`Reversed payment ${paymentId} allocation of ${allocAmount} on invoice ${invoice.id}`);
      };

      if (allocations.length > 0) {
        for (const allocation of allocations) {
          await reverseInvoiceAllocation(allocation.invoice_id, Number(allocation.amount || 0));
          allocatedTotal += Number(allocation.amount || 0);
        }
      } else if (payment.invoice_id) {
        // Legacy payment recorded before payment_allocations existed - it
        // only ever touched this one invoice_id for its full amount.
        await reverseInvoiceAllocation(payment.invoice_id, amount);
        allocatedTotal = amount;
      }

      // Whatever wasn't allocated to a specific invoice was credited to the
      // customer's advance balance - reverse that part too.
      const unallocatedRemainder = Math.max(amount - allocatedTotal, 0);
      if (unallocatedRemainder > 0) {
        await this.db.prepare(
          `UPDATE customers SET advance_balance = MAX(advance_balance - ?, 0), updated_at = CURRENT_TIMESTAMP WHERE id = ?`
        ).run(unallocatedRemainder, payment.customer_id);
        logger.info(`Reversed payment ${paymentId}: removed ${unallocatedRemainder} from customer ${payment.customer_id} advance balance`);
      }

      await this.paymentRepository.delete(paymentId);

      await this.db.exec('COMMIT;');
      logger.info(`Payment deleted: ${paymentId}`);
      return true;
    } catch (error) {
      if (transactionStarted) {
        try {
          await this.db.exec('ROLLBACK;');
        } catch (rollbackError) {}
      }
      logger.error('Failed to delete payment:', error);
      throw error;
    }
  }

  async reconcilePayment(paymentId, userId) {
    try {
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        throw new NotFoundError('Payment');
      }

      await this.paymentRepository.reconcile(paymentId, userId);
      logger.info(`Payment reconciled: ${paymentId}`);
      return true;
    } catch (error) {
      logger.error('Failed to reconcile payment:', error);
      throw error;
    }
  }

  async getUnreconciledPayments(options = {}) {
    try {
      const payments = await this.paymentRepository.findUnreconciled(options);
      return payments.map((p) => this.formatPayment(p));
    } catch (error) {
      logger.error('Failed to get unreconciled payments:', error);
      throw error;
    }
  }

  async getPaymentSummary(invoiceId) {
    try {
      return await this.paymentRepository.getPaymentSummary(invoiceId);
    } catch (error) {
      logger.error('Failed to get payment summary:', error);
      throw error;
    }
  }

  async getPaymentStatistics(options = {}) {
    try {
      const { startDate, endDate } = options;
      
      let whereClause = 'WHERE deleted_at IS NULL';
      const params = [];
      
      if (startDate || endDate) {
        const conditions = [];
        if (startDate) {
          conditions.push('payment_date >= ?');
          params.push(startDate);
        }
        if (endDate) {
          conditions.push('payment_date <= ?');
          params.push(endDate);
        }
        whereClause = 'WHERE deleted_at IS NULL AND ' + conditions.join(' AND ');
      }
      
      // Get overall statistics
      const totalQuery = `
        SELECT 
          COUNT(*) as totalCount,
          COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) as totalCompletedAmount,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completedCount,
          COUNT(CASE WHEN status != 'completed' THEN 1 END) as pendingCount,
          COALESCE(SUM(CASE WHEN status != 'completed' THEN amount ELSE 0 END), 0) as totalPendingAmount
        FROM payments 
        ${whereClause}
      `;
      
      const totalStats = await this.db.prepare(totalQuery).get(...params);
      
      // Get pending invoices and amounts
      const pendingInvoicesQuery = `
        SELECT 
          COUNT(*) as pendingInvoicesCount,
          COALESCE(SUM(CASE 
            WHEN payment_status IN ('unpaid', 'partially_paid') AND amount_due > 0 
            THEN amount_due 
            ELSE 0 
          END), 0) as totalPendingAmount
        FROM invoices 
        WHERE payment_status != 'paid' 
        AND deleted_at IS NULL
      `;
      
      const pendingInvoicesStats = await this.db.prepare(pendingInvoicesQuery).get();
      
      return {
        totalPayments: {
          count: totalStats.totalCount || 0,
          amount: totalStats.totalCompletedAmount || 0
        },
        completed: {
          count: totalStats.completedCount || 0,
          amount: totalStats.totalCompletedAmount || 0
        },
        pending: {
          count: totalStats.pendingCount || 0,
          amount: totalStats.totalPendingAmount || 0
        },
        pendingInvoices: {
          count: pendingInvoicesStats.pendingInvoicesCount || 0,
          amount: pendingInvoicesStats.totalPendingAmount || 0
        }
      };
    } catch (error) {
      logger.error('Failed to get payment statistics:', error);
      throw error;
    }
  }

  async generatePaymentNumber(paymentDate) {
    let month;
    let day;

    if (typeof paymentDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(paymentDate)) {
      const parts = paymentDate.split('-');
      month = (parts[1] || '').padStart(2, '0');
      day = (parts[2] || '').slice(0, 2).padStart(2, '0');
    } else {
      const date = paymentDate ? new Date(paymentDate) : new Date();
      month = (date.getMonth() + 1).toString().padStart(2, '0');
      day = date.getDate().toString().padStart(2, '0');
    }

    const maxRetries = 50;
    let attempt = 0;

    while (attempt < maxRetries) {
      const todayPaymentsQuery = `
        SELECT payment_number
        FROM payments
        WHERE payment_number LIKE ?
          AND deleted_at IS NULL
        ORDER BY payment_number DESC
      `;

      const todayPayments = await this.db.prepare(todayPaymentsQuery).all(`PAY-${month}-${day}-%`);

      let nextNumber = 1;

      if (todayPayments && todayPayments.length > 0) {
        for (const p of todayPayments) {
          if (p?.payment_number) {
            const lastNumber = parseInt(p.payment_number.split('-').pop(), 10);
            if (!isNaN(lastNumber) && lastNumber >= nextNumber) {
              nextNumber = lastNumber + 1;
            }
          }
        }
      }

      if (nextNumber > 99) {
        throw new Error('Daily payment limit exceeded. Maximum 99 payments per day allowed.');
      }

      const paddedNumber = nextNumber.toString().padStart(2, '0');
      const paymentNumber = `PAY-${month}-${day}-${paddedNumber}`;

      const exists = await this.db.prepare(`SELECT 1 FROM payments WHERE payment_number = ? LIMIT 1`).get(paymentNumber);
      if (!exists) {
        return paymentNumber;
      }

      attempt++;
    }

    throw new Error('Unable to generate unique payment number. Please try again.');
  }

  formatPayment(payment) {
    return {
      id: payment.id,
      paymentNumber: payment.payment_number,
      invoiceId: payment.invoice_id,
      customerId: payment.customer_id,
      amount: payment.amount,
      paymentDate: payment.payment_date,
      paymentMethod: payment.payment_method,
      referenceNumber: payment.reference_number,
      notes: payment.notes,
      status: payment.status,
      reconciled: payment.reconciled === 1,
      reconciledAt: payment.reconciled_at,
      reconciledBy: payment.reconciled_by,
      createdBy: payment.created_by,
      createdAt: payment.created_at,
      updatedAt: payment.updated_at
    };
  }
}

export default PaymentService;
