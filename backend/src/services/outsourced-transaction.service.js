import { OutsourcedTransactionRepository } from '../repositories/outsourced-transaction.repository.js';
import { PartnerRepository } from '../repositories/partner.repository.js';
import { JobRepository } from '../repositories/job.repository.js';
import { MaterialRepository } from '../repositories/material.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class OutsourcedTransactionService {
  constructor() {
    this.transactionRepository = new OutsourcedTransactionRepository();
    this.partnerRepository = new PartnerRepository();
    this.jobRepository = new JobRepository();
    this.materialRepository = new MaterialRepository();
  }

  async createTransaction(data, userId) {
    if (!data || !data.partner_id || !data.job_id || !data.date_sent) {
      throw new ValidationError('Partner, job and date sent are required');
    }

    const partner = await this.partnerRepository.findById(data.partner_id);
    if (!partner) throw new NotFoundError('Partner');

    const job = await this.jobRepository.findById(data.job_id);
    if (!job) throw new NotFoundError('Job');

    if (data.material_id) {
      const material = await this.materialRepository.findById(data.material_id);
      if (!material) throw new NotFoundError('Material');
    }

    const transactionNumber = await this.transactionRepository.getNextTransactionNumber();

    const transaction = await this.transactionRepository.create({
      transaction_number: transactionNumber,
      partner_id: data.partner_id,
      job_id: data.job_id,
      material_ownership: data.material_ownership || 'our_stock',
      material_id: data.material_id || null,
      paper_type: data.paper_type || null,
      gsm: data.gsm || null,
      quantity_supplied: Number(data.quantity_supplied || 0),
      sheets_sent: Number(data.sheets_sent || 0),
      sheets_returned: Number(data.sheets_returned || 0),
      actual_consumption: Number(data.actual_consumption || 0),
      wastage: Number(data.wastage || 0),
      processing_charges: Number(data.processing_charges || 0),
      date_sent: data.date_sent,
      date_received: data.date_received || null,
      status: data.status || 'sent',
      notes: data.notes || null,
      created_by: userId || null
    });

    logger.info(`Outsourced transaction recorded: ${transaction.transaction_number} for job ${job.job_number} -> ${partner.name}`);
    return transaction;
  }

  async getTransaction(id) {
    const transaction = await this.transactionRepository.findById(id);
    if (!transaction) throw new NotFoundError('Outsourced transaction');
    return transaction;
  }

  async getByJob(jobId) {
    return this.transactionRepository.findByJob(jobId);
  }

  async getAllTransactions(options = {}) {
    return this.transactionRepository.search(options);
  }

  async updateTransaction(id, data) {
    const transaction = await this.transactionRepository.findById(id);
    if (!transaction) throw new NotFoundError('Outsourced transaction');

    const updateData = {};
    if (data.material_ownership !== undefined) updateData.material_ownership = data.material_ownership;
    if (data.paper_type !== undefined) updateData.paper_type = data.paper_type;
    if (data.gsm !== undefined) updateData.gsm = data.gsm;
    if (data.quantity_supplied !== undefined) updateData.quantity_supplied = Number(data.quantity_supplied);
    if (data.sheets_sent !== undefined) updateData.sheets_sent = Number(data.sheets_sent);
    if (data.sheets_returned !== undefined) updateData.sheets_returned = Number(data.sheets_returned);
    if (data.actual_consumption !== undefined) updateData.actual_consumption = Number(data.actual_consumption);
    if (data.wastage !== undefined) updateData.wastage = Number(data.wastage);
    if (data.processing_charges !== undefined) updateData.processing_charges = Number(data.processing_charges);
    if (data.date_received !== undefined) updateData.date_received = data.date_received;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.transactionRepository.update(id, updateData);
    logger.info(`Outsourced transaction updated: ${id}`);
    return updated;
  }

  async deleteTransaction(id) {
    const transaction = await this.transactionRepository.findById(id);
    if (!transaction) throw new NotFoundError('Outsourced transaction');

    await this.transactionRepository.delete(id);
    logger.info(`Outsourced transaction deleted: ${id}`);
    return true;
  }
}

export default OutsourcedTransactionService;
