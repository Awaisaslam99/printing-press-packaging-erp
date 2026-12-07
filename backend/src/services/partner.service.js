import { PartnerRepository } from '../repositories/partner.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class PartnerService {
  constructor() {
    this.partnerRepository = new PartnerRepository();
  }

  async createPartner(data) {
    if (!data || !data.name) {
      throw new ValidationError('Partner name is required');
    }

    const partnerCode = await this.partnerRepository.getNextPartnerCode();

    const partner = await this.partnerRepository.create({
      partner_code: partnerCode,
      name: data.name,
      partner_type: data.partner_type || 'both',
      phone: data.phone || null,
      address: data.address || null,
      opening_balance: Number(data.opening_balance || 0),
      status: data.status || 'active',
      notes: data.notes || null
    });

    logger.info(`Partner created: ${partner.name} (${partner.partner_code})`);
    return partner;
  }

  async getPartner(partnerId) {
    const partner = await this.partnerRepository.findById(partnerId);
    if (!partner) {
      throw new NotFoundError('Partner');
    }
    return partner;
  }

  async getAllPartners(options = {}) {
    return this.partnerRepository.findAll(options);
  }

  async updatePartner(partnerId, data) {
    const partner = await this.partnerRepository.findById(partnerId);
    if (!partner) {
      throw new NotFoundError('Partner');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.partner_type !== undefined) updateData.partner_type = data.partner_type;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.opening_balance !== undefined) updateData.opening_balance = Number(data.opening_balance);
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.partnerRepository.update(partnerId, updateData);
    logger.info(`Partner updated: ${partnerId}`);
    return updated;
  }

  async deletePartner(partnerId) {
    const partner = await this.partnerRepository.findById(partnerId);
    if (!partner) {
      throw new NotFoundError('Partner');
    }

    await this.partnerRepository.delete(partnerId);
    logger.info(`Partner deleted: ${partnerId}`);
    return true;
  }
}

export default PartnerService;
