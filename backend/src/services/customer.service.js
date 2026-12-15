import { CustomerRepository } from '../repositories/customer.repository.js';
import { InvoiceRepository } from '../repositories/invoice.repository.js';
import { PaymentRepository } from '../repositories/payment.repository.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class CustomerService {
  constructor() {
    this.customerRepository = new CustomerRepository();
    this.invoiceRepository = new InvoiceRepository();
    this.paymentRepository = new PaymentRepository();
  }

  async resetCustomerNumbers() {
    try {
      logger.info('Resetting all customer numbers...');
      
      // Get all customers
      const customers = await this.customerRepository.findAll();
      
      // Reset customer codes in Walk-Date-Number format
      const walkInCustomers = customers.filter(c => c.customer_code && c.customer_code.startsWith('Walk-'));
      
      for (let i = 0; i < walkInCustomers.length; i++) {
        const customer = walkInCustomers[i];
        const dateStr = customer.customer_code.split('-')[1]; // Extract date part
        const newCode = `Walk-${dateStr}-${(i + 1).toString().padStart(2, '0')}`;
        
        await this.customerRepository.update(customer.id, { customer_code: newCode });
        logger.info(`Updated customer ${customer.name} code from ${customer.customer_code} to ${newCode}`);
      }
      
      // Reset auto-increment sequence for new customers
      await this.customerRepository.resetCustomerSequence();
      
      logger.info('Customer numbers reset completed');
      return { success: true, message: 'Customer numbers and auto-increment sequence reset successfully' };
    } catch (error) {
      logger.error('Error resetting customer numbers:', error);
      throw new Error('Failed to reset customer numbers');
    }
  }

  async deleteCustomerWithInvoices(customerId) {
    try {
      logger.info(`Deleting customer ${customerId} and related invoices/payments...`);
      
      // Delete all payments for this customer first
      const payments = await this.paymentRepository.findByCustomer(customerId, { limit: 10000 });
      for (const payment of payments) {
        await this.paymentRepository.delete(payment.id);
        logger.info(`Deleted payment ${payment.payment_number || payment.id}`);
      }
      
      // Get all invoices for this customer
      const invoices = await this.invoiceRepository.findByCustomer(customerId, { limit: 10000 });
      
      // Delete all invoices first
      for (const invoice of invoices) {
        await this.invoiceRepository.delete(invoice.id);
        logger.info(`Deleted invoice ${invoice.invoice_number}`);
      }
      
      // Delete the customer
      await this.customerRepository.delete(customerId);
      
      logger.info(`Customer ${customerId} and related invoices deleted successfully`);
      return { success: true, message: 'Customer and related invoices deleted successfully' };
    } catch (error) {
      logger.error('Error deleting customer and invoices:', error);
      throw new Error('Failed to delete customer and invoices');
    }
  }

  async createCustomer(data) {
    try {
      logger.info('Creating customer with data:', data);
      
      let customerCode = data.customer_code;
      logger.info('Initial customerCode from data:', customerCode);
      
      if (!customerCode) {
        customerCode = await this.customerRepository.getNextCustomerCode();
        logger.info('Generated customerCode:', customerCode);
      } else {
        // Check if provided code already exists
        const existingCode = await this.customerRepository.findByCode(customerCode);
        if (existingCode) {
          throw new ConflictError('Customer code already exists');
        }
      }

      // Email check removed - email field no longer exists in customer structure

      const customerData = {
        customer_code: customerCode,
        customer_type: data.customer_type || 'business',
        name: data.name, // Required for both types
        mobile: data.mobile // Required for both types
      };

      // Handle Business Customer specific fields
      if (data.customer_type === 'business') {
        customerData.business_name = data.business_name;
        customerData.cnic = data.cnic;
        customerData.address = data.address;
      }
      
      // Common optional field
      customerData.status = data.status || 'active';
      
      logger.info('Final customer data for creation:', customerData);

      const customer = await this.customerRepository.create(customerData);

      logger.info(`Customer created: ${customer?.customer_code || 'unknown'}`);
      return this.formatCustomer(customer);
    } catch (error) {
      logger.error('Failed to create customer:', error);
      throw error;
    }
  }

  async getCustomer(customerId) {
    try {
      const customer = await this.customerRepository.findById(customerId);
      if (!customer) {
        throw new NotFoundError('Customer');
      }

      const summary = await this.customerRepository.getCustomerSummary(customerId);
      return { ...this.formatCustomer(customer), ...summary };
    } catch (error) {
      logger.error('Failed to get customer:', error);
      throw error;
    }
  }

  async getAllCustomers(options = {}) {
    try {
      const customers = await this.customerRepository.findAll(options);
      return customers.map(c => this.formatCustomer(c));
    } catch (error) {
      logger.error('Failed to get customers:', error);
      throw error;
    }
  }

  async countCustomers(options = {}) {
    try {
      return this.customerRepository.countWithSearch(options.search || '');
    } catch (error) {
      logger.error('Failed to count customers:', error);
      throw error;
    }
  }

  async getActiveCustomers(options = {}) {
    try {
      const customers = await this.customerRepository.findActive(options);
      return customers.map(c => this.formatCustomer(c));
    } catch (error) {
      logger.error('Failed to get active customers:', error);
      throw error;
    }
  }

  async updateCustomer(customerId, data) {
    try {
      const customer = await this.customerRepository.findById(customerId);
      if (!customer) {
        throw new NotFoundError('Customer');
      }

      const updated = await this.customerRepository.update(customerId, data);
      logger.info(`Customer updated: ${customerId}`);
      return this.formatCustomer(updated);
    } catch (error) {
      logger.error('Failed to update customer:', error);
      throw error;
    }
  }

  async deleteCustomer(customerId) {
    try {
      const customer = await this.customerRepository.findById(customerId);
      if (!customer) {
        throw new NotFoundError('Customer');
      }

      await this.customerRepository.delete(customerId);
      logger.info(`Customer deleted: ${customerId}`);
      return true;
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        logger.error('Failed to delete customer due to constraint (existing invoices or payments)', error);
        throw new ConflictError('Cannot delete customer because they have existing invoices or payments. Please use the "Delete with Invoices" option.');
      }
      logger.error('Failed to delete customer:', error);
      throw error;
    }
  }

  async getCustomerInvoices(customerId, options = {}) {
    try {
      const customer = await this.customerRepository.findById(customerId);
      if (!customer) {
        throw new NotFoundError('Customer');
      }

      const invoices = await this.invoiceRepository.findByCustomer(customerId, options);
      return invoices;
    } catch (error) {
      logger.error('Failed to get customer invoices:', error);
      throw error;
    }
  }

  formatCustomer(customer) {
    return {
      id: customer.id,
      customer_code: customer.customer_code,
      customer_type: customer.customer_type,
      business_name: customer.business_name,
      name: customer.name,
      mobile: customer.mobile,
      cnic: customer.cnic,
      address: customer.address,
      status: customer.status,
      advance_balance: Number(customer.advance_balance || 0),
      total_due: Number(customer.total_due || 0),
      total_paid: Number(customer.total_paid || 0),
      total_invoiced: Number(customer.total_invoiced || 0),
      ledger_debits: Number(customer.ledger_debits || 0),
      ledger_credits: Number(customer.ledger_credits || 0),
      net_due: Math.max(
        Number(customer.total_due || 0) + Number(customer.ledger_debits || 0) - Number(customer.ledger_credits || 0) - Number(customer.advance_balance || 0),
        0
      ),
      created_at: customer.created_at,
      updated_at: customer.updated_at
    };
  }
}

export default CustomerService;
