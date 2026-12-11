import { LedgerEntryRepository } from '../repositories/ledger-entry.repository.js';
import { CustomerRepository } from '../repositories/customer.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class LedgerEntryService {
  constructor() {
    this.entryRepository = new LedgerEntryRepository();
    this.customerRepository = new CustomerRepository();
  }

  // A manual debit (customer owes more - e.g. a correction) or credit
  // (customer owes less - e.g. a write-off) against the computed ledger.
  // Never edits invoices/payments directly, so the invoice/payment totals
  // stay an accurate record of what was actually billed and collected.
  async createEntry(data, userId) {
    if (!data || !data.customer_id || !data.amount || !data.entry_type || !data.description || !data.entry_date) {
      throw new ValidationError('Customer, entry type, amount, description and entry date are required');
    }

    const amount = Number(data.amount);
    if (!(amount > 0)) {
      throw new ValidationError('Amount must be greater than zero');
    }

    if (!['debit', 'credit'].includes(data.entry_type)) {
      throw new ValidationError('Entry type must be debit or credit');
    }

    const customer = await this.customerRepository.findById(data.customer_id);
    if (!customer) throw new NotFoundError('Customer');

    const entry = await this.entryRepository.create({
      customer_id: data.customer_id,
      entry_type: data.entry_type,
      amount,
      description: data.description,
      entry_date: data.entry_date,
      created_by: userId || null
    });

    logger.info(`Ledger entry recorded: ${data.entry_type} ${amount} for customer ${customer.name}`);
    return entry;
  }

  async getEntry(id) {
    const entry = await this.entryRepository.findById(id);
    if (!entry) throw new NotFoundError('Ledger entry');
    return entry;
  }

  async getAllEntries(options = {}) {
    return this.entryRepository.search(options);
  }

  async deleteEntry(id) {
    const entry = await this.entryRepository.findById(id);
    if (!entry) throw new NotFoundError('Ledger entry');

    await this.entryRepository.delete(id);
    logger.info(`Ledger entry deleted: ${id}`);
    return true;
  }
}

export default LedgerEntryService;
