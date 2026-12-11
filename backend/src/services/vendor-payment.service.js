import { VendorPaymentRepository } from '../repositories/vendor-payment.repository.js';
import { PartnerRepository } from '../repositories/partner.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class VendorPaymentService {
  constructor() {
    this.paymentRepository = new VendorPaymentRepository();
    this.partnerRepository = new PartnerRepository();
  }

  // One payment is one ledger entry against the partner's running balance -
  // same no-auto-split rule as customer payments (BRD Section 4), mirrored
  // here for vendors (Section 7).
  async createPayment(data, userId) {
    if (!data || !data.partner_id || !data.amount || !data.payment_date) {
      throw new ValidationError('Partner, amount and payment date are required');
    }

    const amount = Number(data.amount);
    if (!(amount > 0)) {
      throw new ValidationError('Amount must be greater than zero');
    }

    const partner = await this.partnerRepository.findById(data.partner_id);
    if (!partner) throw new NotFoundError('Partner');

    const paymentNumber = await this.paymentRepository.getNextPaymentNumber();

    const payment = await this.paymentRepository.create({
      payment_number: paymentNumber,
      partner_id: data.partner_id,
      amount,
      payment_date: data.payment_date,
      payment_method: data.payment_method || 'cash',
      reference_number: data.reference_number || null,
      notes: data.notes || null,
      created_by: userId || null
    });

    logger.info(`Vendor payment recorded: ${payment.payment_number} to ${partner.name}`);
    return payment;
  }

  async getPayment(id) {
    const payment = await this.paymentRepository.findById(id);
    if (!payment) throw new NotFoundError('Vendor payment');
    return payment;
  }

  async getAllPayments(options = {}) {
    return this.paymentRepository.search(options);
  }

  async updatePayment(id, data) {
    const payment = await this.paymentRepository.findById(id);
    if (!payment) throw new NotFoundError('Vendor payment');

    const updateData = {};
    if (data.payment_method !== undefined) updateData.payment_method = data.payment_method;
    if (data.reference_number !== undefined) updateData.reference_number = data.reference_number;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.paymentRepository.update(id, updateData);
    logger.info(`Vendor payment updated: ${id}`);
    return updated;
  }

  async deletePayment(id) {
    const payment = await this.paymentRepository.findById(id);
    if (!payment) throw new NotFoundError('Vendor payment');

    await this.paymentRepository.delete(id);
    logger.info(`Vendor payment deleted: ${id}`);
    return true;
  }
}

export default VendorPaymentService;
