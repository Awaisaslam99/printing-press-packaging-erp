import { InvoiceRepository } from '../repositories/invoice.repository.js';
import { InvoiceItemRepository } from '../repositories/invoice-item.repository.js';
import { CustomerRepository } from '../repositories/customer.repository.js';
import { JobRepository } from '../repositories/job.repository.js';
import { getDatabase } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class InvoiceService {
  constructor() {
    this.db = null;
    this.invoiceRepository = new InvoiceRepository();
    this.invoiceItemRepository = new InvoiceItemRepository();
    this.customerRepository = new CustomerRepository();
    this.jobRepository = new JobRepository();
    this.db = getDatabase();
  }

  async resetInvoiceNumbers() {
    try {
      logger.info('Resetting all invoice numbers...');

      // Must match the INV-XXXX format generateInvoiceNumber() produces and
      // parses - a differently-shaped number here (e.g. with a year segment)
      // makes generateInvoiceNumber() unable to see it when computing the
      // next number, so new invoices collide with ones issued post-reset.
      // Also fetch every invoice, not just the repository's default page of
      // 100, or invoices past the first page silently keep their old number
      // while new ones get renumbered into the same range.
      const invoices = await this.invoiceRepository.findAll({ limit: 1000000, orderBy: 'id', orderDir: 'ASC' });

      // Renumber all invoices sequentially
      for (let i = 0; i < invoices.length; i++) {
        const invoice = invoices[i];
        const newInvoiceNumber = `INV-${(i + 1).toString().padStart(4, '0')}`;

        await this.invoiceRepository.update(invoice.id, { invoice_number: newInvoiceNumber });
        logger.info(`Updated invoice ${invoice.invoice_number} to ${newInvoiceNumber}`);
      }

      logger.info('Invoice numbers reset completed');
      return { success: true, message: 'Invoice numbers reset successfully' };
    } catch (error) {
      logger.error('Error resetting invoice numbers:', error);
      throw new Error('Failed to reset invoice numbers');
    }
  }

  async clearAllData() {
    try {
      logger.info('Clearing all data...');
      
      // Delete all invoices first
      await this.invoiceRepository.deleteAll();
      
      // Delete all customers
      await this.customerRepository.deleteAll();
      
      logger.info('All data cleared successfully');
      return { success: true, message: 'All data cleared successfully' };
    } catch (error) {
      logger.error('Error clearing all data:', error);
      throw new Error('Failed to clear all data');
    }
  }

  async createInvoice(data, userId) {
    try {
      let customerId = data.customer_id;
      const invoiceType = data.invoice_type || 'business';
      
      logger.info(`Creating ${invoiceType} invoice with data:`, data);
      
      // Handle different invoice types
      if (invoiceType === 'temporary') {
        // Temporary invoices are handled in frontend only (session storage)
        // Return a mock response for consistency
        const tempInvoiceNumber = this.generateTempInvoiceNumber();
        logger.info(`Temporary invoice ${tempInvoiceNumber} created in session`);
        return {
          success: true,
          message: 'Temporary invoice created successfully',
          data: {
            invoice_number: tempInvoiceNumber,
            invoice_type: 'temporary',
            customer_name: data.name,
            customer_mobile: data.customer_mobile,
            invoice_date: data.invoice_date,
            due_date: data.due_date,
            items: data.items,
            sub_total: this.calculateSubTotal(data.items),
            discount_amount: data.discount_amount || 0,
            tax_amount: data.tax_amount || 0,
            grand_total: this.calculateGrandTotal(data.items, data.discount_amount, data.tax_amount),
            status: data.status || 'Unpaid',
            notes: data.notes,
            created_at: new Date().toISOString()
          }
        };
      } else if (invoiceType === 'walk-through') {
        // Create or find a walk-through customer record
        if (!data.name) {
          throw new ValidationError('Customer name is required for walk-through invoices');
        }
        
        // If customer_id is provided, use the existing customer
        if (customerId) {
          // Validate the existing customer is a walk-through customer
          const customer = await this.customerRepository.findById(customerId);
          if (!customer) {
            throw new NotFoundError('Customer');
          }
          if (customer.customer_type !== 'walk-through') {
            throw new ValidationError('Selected customer is not a walk-through customer');
          }
          logger.info(`Using existing walk-through customer: ${customer.name} with ID: ${customerId}`);
        } else {
          // Create new walk-through customer
          logger.info(`Creating walk-through invoice with name: "${data.name}", mobile: "${data.customer_mobile}"`);
          customerId = await this.createWalkThroughCustomer(data.name, data.customer_mobile);
          logger.info(`Walk-through customer created/found with ID: ${customerId}`);
        }
      } else if (invoiceType === 'business') {
        // For business invoices, customer_id is required
        if (!customerId) {
          throw new ValidationError('Customer selection is required for business invoices');
        }
        // Validate business customer exists
        const customer = await this.customerRepository.findById(customerId);
        if (!customer) {
          throw new NotFoundError('Customer');
        }
        if (customer.customer_type !== 'business') {
          throw new ValidationError('Selected customer is not a business customer');
        }
      } else {
        throw new ValidationError('Invalid invoice type');
      }

      // Item 30: when an invoice is created from a completed job, make sure
      // that job is actually completed and not already billed before we
      // link it - otherwise a job could be invoiced twice or billed before
      // production is actually done.
      let job = null;
      if (data.job_id) {
        job = await this.jobRepository.findById(data.job_id);
        if (!job) {
          throw new NotFoundError('Job');
        }
        if (job.status !== 'done') {
          throw new ValidationError('Only completed jobs can be invoiced.');
        }
        if (job.invoice_id) {
          throw new ValidationError('This job has already been invoiced.');
        }
      }

      const invoiceNumber = await this.generateInvoiceNumber();

      // Calculate sub_total from items
      let subTotal = 0;
      if (data.items && data.items.length > 0) {
        subTotal = data.items.reduce((sum, item) => {
          return sum + (item.quantity || 0) * (item.unit_price || 0);
        }, 0);
      }

      // Calculate grand_total
      const discountAmount = data.discount_amount || 0;
      const taxAmount = data.tax_amount || 0;
      const grandTotal = subTotal - discountAmount + taxAmount;

      logger.info(`Creating invoice with customerId: ${customerId}, type: ${invoiceType}`);
      const invoice = await this.invoiceRepository.create({
        invoice_number: invoiceNumber,
        customer_id: customerId,
        invoice_type: invoiceType,
        invoice_date: data.invoice_date,
        due_date: data.due_date,
        subtotal: subTotal,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total_amount: grandTotal,
        // amount_paid/payment_status must never be set from a client-supplied
        // status label - a "Paid"/"Partial" invoice must be backed by a real
        // payment record (see PaymentService.recordPayment), never faked at
        // creation time. Every new invoice starts unpaid; the advance-balance
        // auto-apply block below is the only thing allowed to change that.
        amount_paid: 0,
        amount_due: grandTotal,
        status: 'draft',
        payment_status: 'unpaid',
        notes: data.notes || null,
        created_by: userId
      });

      if (data.items && data.items.length > 0 && invoice.id) {
        let lineNumber = 1;

        for (const item of data.items) {
          const lineTotal = (item.quantity || 0) * (item.unit_price || 0);

          try {
            await this.invoiceItemRepository.create({
              invoice_id: invoice.id,
              line_number: lineNumber,
              description: item.description,
              quantity: item.quantity,
              unit_price: item.unit_price,
              line_total: lineTotal
            });
          } catch (itemError) {
            logger.error('Error creating invoice item:', itemError);
            throw itemError;
          }

          lineNumber++;
        }
      }

      // BRD §4 / design note: advance use against an invoice must be an
      // explicit allocation, never automatic or hidden - only apply it when
      // the caller explicitly asked to (e.g. a checked "Apply advance
      // balance" box in the invoice form), not on every business invoice.
      if (invoiceType === 'business' && customerId && data.applyAdvanceBalance) {
        const db = (await import('../config/database.js')).getDatabase();
        const dbCustomer = await db.prepare('SELECT advance_balance FROM customers WHERE id = ?').get(customerId);
        if (dbCustomer && dbCustomer.advance_balance > 0) {
          const amountToApply = Math.min(dbCustomer.advance_balance, grandTotal);
          
          if (amountToApply > 0) {
            const paymentNumber = `ADV-${Date.now().toString().slice(-6)}`;
            // payment_method is constrained to cash/check/bank_transfer/
            // credit_card/online/other at the DB level (migration 009) -
            // 'Advance Balance' would violate that CHECK and throw.
            await db.prepare(`
              INSERT INTO payments (payment_number, invoice_id, customer_id, amount, payment_date, payment_method, reference_number, status, created_by)
              VALUES (?, ?, ?, ?, DATE('now'), 'other', 'Advance balance applied', 'completed', ?)
            `).run(paymentNumber, invoice.id, customerId, amountToApply, userId);

            await db.prepare('UPDATE customers SET advance_balance = advance_balance - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
              .run(amountToApply, customerId);

            // Reflect the applied advance on the invoice itself - otherwise
            // it keeps showing the full grand_total as due even though part
            // (or all) of it was just paid from the customer's advance balance.
            const newAmountPaid = Number(invoice.amount_paid || 0) + amountToApply;
            const newAmountDue = Math.max(grandTotal - newAmountPaid, 0);
            const newPaymentStatus = newAmountDue <= 0 ? 'paid' : 'partially_paid';
            const newStatus = newAmountDue <= 0 ? 'paid' : invoice.status;

            await db.prepare(`
              UPDATE invoices
              SET amount_paid = ?, amount_due = ?, payment_status = ?, status = ?, updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `).run(newAmountPaid, newAmountDue, newPaymentStatus, newStatus, invoice.id);

            // Keep the in-memory invoice (used below to build the response) in sync.
            invoice.amount_paid = newAmountPaid;
            invoice.amount_due = newAmountDue;
            invoice.payment_status = newPaymentStatus;
            invoice.status = newStatus;

            logger.info(`Applied ${amountToApply} from advance balance to new invoice ${invoice.id}`);
          }
        }
      }

      if (job && invoice.id) {
        // Item 31: once a job is billed it's closed - invoice_id keeps the
        // link, and status 'invoiced' drops it out of the default Active
        // Jobs view (job.repository.js search()) without deleting anything;
        // its production history and costing stay exactly as they were.
        await this.jobRepository.update(job.id, { invoice_id: invoice.id, status: 'invoiced' });
        logger.info(`Linked job ${job.job_number} to invoice ${invoiceNumber}`);
      }

      logger.info(`Invoice created: ${invoiceNumber}`);

      // Only format invoice if it exists and has valid data
      if (invoice && invoice.id) {
        const formattedInvoice = await this.formatInvoice(invoice);
        logger.info(`Formatted invoice: ${JSON.stringify(formattedInvoice)}`);
        return formattedInvoice;
      } else {
        logger.error('Invoice creation failed: Invalid invoice data');
        throw new Error('Failed to create invoice: Invalid data returned');
      }
    } catch (error) {
      logger.error('Failed to create invoice:', error);
      throw error;
    }
  }

  async getInvoice(invoiceId) {
    try {
      logger.info(`Getting invoice with ID: ${invoiceId}`);
      const invoice = await this.invoiceRepository.findById(invoiceId);
      if (!invoice) {
        throw new NotFoundError('Invoice');
      }

      logger.info('Found invoice:', invoice);

      // Get invoice items
      const items = await this.invoiceItemRepository.findByInvoice(invoiceId);
      logger.info('Found invoice items:', items);
      logger.info('Items type:', typeof items);
      logger.info('Items length:', items ? items.length : 'undefined/null');

      const formattedInvoice = await this.formatInvoice(invoice);
      logger.info('Formatted invoice:', formattedInvoice);

      const result = { ...formattedInvoice, items };
      logger.info('Final invoice result:', result);
      logger.info('Final invoice grand_total:', result.grand_total);
      logger.info('Final invoice amount_paid:', result.amount_paid);

      return result;
    } catch (error) {
      logger.error('Failed to get invoice:', error);
      throw error;
    }
  }

  async getAllInvoices(options = {}) {
    try {
      const invoices = await this.invoiceRepository.findAll(options);
      const formattedInvoices = [];
      for (const invoice of invoices) {
        formattedInvoices.push(await this.formatInvoice(invoice));
      }
      return formattedInvoices;
    } catch (error) {
      logger.error('Failed to get invoices:', error);
      throw error;
    }
  }

  async getInvoicesByCustomer(customerId, options = {}) {
    try {
      console.log(`Getting invoices for customer ID: ${customerId}`);
      
      // First try by customer_id
      const invoices = await this.invoiceRepository.findByCustomer(customerId, options);
      console.log(`Found ${invoices.length} invoices by customer_id`);
      
      // If no invoices found, get customer details and try by name
      if (!invoices || invoices.length === 0) {
        console.log('No invoices found by customer_id, checking customer details...');
        
        const customer = await this.customerRepository.findById(customerId);
        console.log('Customer details:', customer);
        
        if (customer) {
          // Try by customer name
          if (customer.name) {
            console.log(`Trying to find invoices by customer name: "${customer.name}"`);
            const invoicesByName = await this.invoiceRepository.findByCustomerName(customer.name, options);
            console.log(`Found ${invoicesByName.length} invoices by customer name`);
            
            if (invoicesByName && invoicesByName.length > 0) {
              const formattedInvoices = [];
              for (const invoice of invoicesByName) {
                formattedInvoices.push(await this.formatInvoice(invoice));
              }
              return formattedInvoices;
            }
          }
          
          // For walk-through customers, also try business_name if available
          if (customer.customer_type === 'walk-through' && customer.business_name) {
            console.log(`Trying to find invoices by business name: "${customer.business_name}"`);
            const invoicesByBusinessName = await this.invoiceRepository.findByCustomerName(customer.business_name, options);
            console.log(`Found ${invoicesByBusinessName.length} invoices by business name`);
            
            if (invoicesByBusinessName && invoicesByBusinessName.length > 0) {
              const formattedInvoices = [];
              for (const invoice of invoicesByBusinessName) {
                formattedInvoices.push(await this.formatInvoice(invoice));
              }
              return formattedInvoices;
            }
          }
        }
      }
      
      // Format and return invoices found by customer_id
      if (invoices && Array.isArray(invoices)) {
        const formattedInvoices = [];
        for (const invoice of invoices) {
          formattedInvoices.push(await this.formatInvoice(invoice));
        }
        return formattedInvoices;
      }
      
      // Return empty array if no invoices found
      console.log('No invoices found, returning empty array');
      return [];
    } catch (error) {
      console.error('Failed to get customer invoices:', error);
      logger.error('Failed to get customer invoices:', error);
      throw error;
    }
  }

  async updateInvoice(invoiceId, data) {
    try {
      const invoice = await this.invoiceRepository.findById(invoiceId);
      if (!invoice) {
        throw new NotFoundError('Invoice');
      }

      logger.info(`Updating invoice ${invoiceId} with data:`, data);

      // Prepare update data with proper field mapping
      logger.info('Raw update data received:', data);

      // amount_paid reflects real payments already recorded against this
      // invoice and must never be reset by an edit to its items/totals.
      // amount_due and payment_status are derived from the new total against
      // that existing amount_paid, not from a status the UI happens to send,
      // so they never go stale relative to the new grand_total.
      const newTotalAmount = data.grand_total !== undefined ? Number(data.grand_total) || 0 : Number(invoice.total_amount || 0);
      const amountPaid = Number(invoice.amount_paid || 0);
      const newAmountDue = Math.max(newTotalAmount - amountPaid, 0);
      const newPaymentStatus = newAmountDue <= 0 ? 'paid' : (amountPaid > 0 ? 'partially_paid' : 'unpaid');

      const updateData = {
        customer_id: data.customer_id,
        invoice_date: data.invoice_date,
        due_date: data.due_date,
        subtotal: data.sub_total || 0,
        discount_amount: data.discount_amount || 0,
        tax_amount: data.tax_amount || 0,
        total_amount: newTotalAmount,
        amount_due: newAmountDue,
        payment_status: newPaymentStatus,
        notes: data.notes || null,
        updated_at: new Date().toISOString()
      };

      logger.info('Update data with field mapping:', updateData);
      logger.info(`sub_total: ${data.sub_total}, grand_total: ${data.grand_total}, amount_paid: ${amountPaid}, new amount_due: ${newAmountDue}`);

      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      logger.info('Update data prepared:', updateData);

      const updated = await this.invoiceRepository.update(invoiceId, updateData);
      logger.info(`Invoice updated: ${invoiceId}`);
      logger.info('Updated invoice from database:', updated);

      // Update invoice items if provided
      if (data.items && data.items.length > 0) {
        // Delete existing items
        this.invoiceItemRepository.deleteByInvoice(invoiceId);
        
        // Create new items
        let lineNumber = 1;
        for (const item of data.items) {
          const lineTotal = (item.quantity || 0) * (item.unit_price || 0);
          
          await this.invoiceItemRepository.create({
            invoice_id: invoiceId,
            line_number: lineNumber,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unit_price,
            line_total: lineTotal
          });
          
          lineNumber++;
        }
        
        logger.info(`Updated ${data.items.length} invoice items`);
      }

      return await this.formatInvoice(updated);
    } catch (error) {
      logger.error('Failed to update invoice:', error);
      throw error;
    }
  }

  async deleteInvoice(invoiceId) {
    try {
      const invoice = await this.invoiceRepository.findById(invoiceId);
      if (!invoice) {
        throw new NotFoundError('Invoice');
      }

      // An invoice with payments already recorded against it must not be
      // deleted out from under them: the payments would be left pointing at
      // a hidden invoice, and the money they represent would disappear from
      // every ledger/report that joins on the invoice. Delete the payments
      // first (which reverses their effect) if the invoice truly needs to go.
      if (Number(invoice.amount_paid || 0) > 0) {
        throw new ValidationError('Cannot delete an invoice that has payments recorded against it. Delete those payments first.');
      }

      this.invoiceRepository.delete(invoiceId);
      logger.info(`Invoice deleted: ${invoiceId}`);
      return true;
    } catch (error) {
      logger.error('Failed to delete invoice:', error);
      throw error;
    }
  }

  getOutstandingInvoices() {
    try {
      return this.invoiceRepository.getOutstandingInvoices();
    } catch (error) {
      logger.error('Failed to get outstanding invoices:', error);
      throw error;
    }
  }

  calculateLineTotal(item) {
    return (item.quantity || 0) * (item.unit_price || 0);
  }

  calculateTax(amount, taxRate) {
    return amount * (taxRate || 0) / 100;
  }

  calculateDiscount(amount, discountRate) {
    return amount * (discountRate || 0) / 100;
  }

  async generateInvoiceNumber() {
    logger.info(`Generating sequential invoice number`);
    
    const maxRetries = 10;
    let attempt = 0;
    
    while (attempt < maxRetries) {
      try {
        // Query the database to find the highest invoice number matching the pattern INV-XXXX
        const query = `
          SELECT invoice_number 
          FROM invoices 
          WHERE invoice_number LIKE 'INV-%' 
          ORDER BY invoice_number DESC
        `;
        
        const invoices = await this.db.prepare(query).all();
        
        let nextNumber = 1;
        
        if (invoices && invoices.length > 0) {
          // Find the maximum numeric value from all valid continuous invoice numbers.
          // Read the LAST segment rather than requiring exactly 2, so an older or
          // differently-shaped number already in the table (e.g. INV-2026-0012)
          // is still recognized instead of being silently ignored.
          let maxNum = 0;
          for (const invoice of invoices) {
            if (invoice && invoice.invoice_number) {
              const parts = invoice.invoice_number.split('-');
              if (parts.length >= 2 && parts[0] === 'INV') {
                const num = parseInt(parts[parts.length - 1], 10);
                if (!isNaN(num) && num > maxNum) {
                  maxNum = num;
                }
              }
            }
          }
          if (maxNum > 0) {
            nextNumber = maxNum + 1;
          }
        }
        
        // Format the number to be at least 4 digits, padded with zeros
        const paddedNumber = nextNumber.toString().padStart(4, '0');
        const invoiceNumber = `INV-${paddedNumber}`;
        
        logger.info(`Attempting to use invoice number: ${invoiceNumber}`);
        
        // Verify this invoice number doesn't exist
        const existsQuery = `SELECT 1 FROM invoices WHERE invoice_number = ? LIMIT 1`;
        const exists = await this.db.prepare(existsQuery).get(invoiceNumber);
        
        if (!exists) {
          logger.info(`Successfully generated unique invoice number: ${invoiceNumber} (attempt ${attempt + 1})`);
          return invoiceNumber;
        } else {
          // If it exists, increment and retry
          logger.warn(`Invoice number ${invoiceNumber} already exists, retrying...`);
          attempt++;
        }
      } catch (error) {
        logger.error(`Error generating invoice number (attempt ${attempt + 1}):`, error);
        attempt++;
        
        if (attempt >= maxRetries) {
          logger.error(`Failed to generate unique invoice number after ${maxRetries} attempts`);
          throw new Error('Unable to generate unique invoice number. Please try again.');
        }
      }
    }
    
    // If we get here, something is seriously wrong
    logger.error(`Critical error: Unable to generate invoice number after ${maxRetries} attempts`);
    throw new Error('Critical error: Unable to generate invoice number. Please contact support.');
  }

  generateTempInvoiceNumber() {
    // Generate a sequential number for temp invoices (fallback for backend mock responses)
    const timestamp = Date.now().toString().slice(-4);
    return `Temp-${timestamp}`;
  }

  calculateSubTotal(items) {
    if (!items || items.length === 0) return 0;
    return items.reduce((sum, item) => {
      return sum + (item.quantity || 0) * (item.unit_price || 0);
    }, 0);
  }

  calculateGrandTotal(items, discountAmount = 0, taxAmount = 0) {
    const subTotal = this.calculateSubTotal(items);
    return subTotal - (discountAmount || 0) + (taxAmount || 0);
  }

  async createWalkThroughCustomer(customerName, customerMobile) {
    try {
      // Generate a unique customer code for walk-through customer in format WT-MONTH-DATE-Number
      const today = new Date();
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const date = today.getDate().toString().padStart(2, '0');
      
      // Check if walk-through customer with same name and mobile already exists
      logger.info(`Checking for existing walk-through customer: name="${customerName}", mobile="${customerMobile}"`);
      
      // First, let's see what walk-through customers exist
      const allWalkThroughCustomers = this.db.prepare(`
        SELECT id, name, mobile, customer_code FROM customers 
          WHERE customer_type = 'walk-through'
      `).all();
      logger.info(`All existing walk-through customers:`, allWalkThroughCustomers);
      
      const existingCustomerQuery = this.db.prepare(`
        SELECT id FROM customers 
          WHERE name = ? AND customer_type = 'walk-through'
          ${customerMobile ? 'AND mobile = ?' : ''}
      `);
      
      const queryParams = [customerName];
      if (customerMobile) {
        queryParams.push(customerMobile);
      }
      
      const existingCustomerByName = existingCustomerQuery.get(...queryParams);
      logger.info(`Existing customer query result:`, existingCustomerByName);
      
      if (existingCustomerByName && existingCustomerByName.id) {
        logger.info(`Found existing walk-through customer: ${customerName} with ID: ${existingCustomerByName.id}`);
        return existingCustomerByName.id;
      }
      
      // Try to generate a unique customer code
      let customerCode;
      let todayCount = 1;
      let attempts = 0;
      const maxAttempts = 10;
      
      do {
        // Get count of walk-through customers for today to generate sequential number
        const todayWalkThroughCountQuery = `
          SELECT COUNT(*) as count FROM customers 
          WHERE customer_code LIKE 'WT-${month}-${date}-%'
        `;
        const todayCountResult = this.db.prepare(todayWalkThroughCountQuery).get();
        todayCount = (todayCountResult?.count || 0) + attempts + 1;
        
        // Format with leading zeros (01, 02, 03, etc.)
        const paddedNumber = todayCount.toString().padStart(2, '0');
        customerCode = `WT-${month}-${date}-${paddedNumber}`;
        
        // Check if this customer code already exists
        const existingCustomerByCode = this.db.prepare(`
          SELECT id FROM customers 
            WHERE customer_code = ?
        `).get(customerCode);
        
        if (!existingCustomerByCode) {
          // Found a unique code
          break;
        }
        
        // If exists, try the next number
        attempts++;
        
        if (attempts >= maxAttempts) {
          // If we can't find a unique code after many attempts, use timestamp fallback
          const timestamp = Date.now();
          customerCode = `WT-${timestamp}`;
          break;
        }
      } while (attempts < maxAttempts);
      
      logger.info(`SQL Query result for existing customer by name:`, existingCustomerByName);
      logger.info(`Generated customer code: ${customerCode}`);
      
      // Create new walk-through customer using customer repository
      const customerData = {
        customer_code: customerCode,
        customer_type: 'walk-through',
        name: customerName,
        mobile: customerMobile || '',
        status: 'active'
      };
      
      logger.info(`Creating walk-through customer with data:`, customerData);
      const newCustomer = await this.customerRepository.create(customerData);
      logger.info(`Created walk-through customer: ${customerName} with ID: ${newCustomer.id} and code: ${customerCode}`);
      return newCustomer.id;
    } catch (error) {
      logger.error('Failed to create walk-through customer:', error);
      throw new Error('Failed to create walk-through customer record');
    }
  }

  async formatInvoice(invoice) {
    // Get customer information
    logger.info(`Fetching customer for invoice ${invoice.invoice_number}, customer_id: ${invoice.customer_id}`);
    const customer = await this.customerRepository.findById(invoice.customer_id);
    logger.info(`Found customer:`, customer ? { id: customer.id, name: customer.name } : null);
    
    return {
      id: invoice.id,
      invoice_number: invoice.invoice_number,
      customer_id: invoice.customer_id,
      customer: customer ? {
        id: customer.id,
        name: customer.name,
        business_name: customer.business_name,
        mobile: customer.mobile,
        phone: customer.phone
      } : null,
      invoice_date: invoice.invoice_date,
      due_date: invoice.due_date,
      sub_total: invoice.subtotal,
      discount_amount: invoice.discount_amount,
      tax_amount: invoice.tax_amount,
      grand_total: invoice.total_amount,
      amount_paid: invoice.amount_paid || 0,
      status: invoice.payment_status,
      notes: invoice.notes,
      created_at: invoice.created_at,
      updated_at: invoice.updated_at
    };
  }
}

export default InvoiceService;
