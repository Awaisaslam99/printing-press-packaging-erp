import { MaterialPurchaseRepository } from '../repositories/material-purchase.repository.js';
import { MaterialRepository } from '../repositories/material.repository.js';
import { PartnerRepository } from '../repositories/partner.repository.js';
import { JobRepository } from '../repositories/job.repository.js';
import { getDatabase } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class MaterialPurchaseService {
  constructor() {
    this.db = getDatabase();
    this.purchaseRepository = new MaterialPurchaseRepository();
    this.materialRepository = new MaterialRepository();
    this.partnerRepository = new PartnerRepository();
    this.jobRepository = new JobRepository();
  }

  // Records a purchase and adds its quantity onto the material's current_stock
  // in the same transaction - current_stock only ever moves through this path
  // or MaterialConsumptionService, never a direct edit (see material.service.js).
  async createPurchase(data, userId) {
    if (!data || !data.partner_id || !data.material_id || !data.quantity || !data.purchase_date) {
      throw new ValidationError('Partner, material, quantity and purchase date are required');
    }

    const quantity = Number(data.quantity);
    if (!(quantity > 0)) {
      throw new ValidationError('Quantity must be greater than zero');
    }
    const rate = Number(data.rate || 0);

    const partner = await this.partnerRepository.findById(data.partner_id);
    if (!partner) throw new NotFoundError('Partner');
    // An inactive vendor shouldn't be selectable for a *new* purchase by
    // accident - historical purchases already linked to them are untouched,
    // this only blocks creating a new one unless explicitly overridden.
    if (partner.status === 'inactive' && !data.allowInactivePartner) {
      throw new ValidationError('This vendor is inactive. Reactivate the vendor or confirm the override to purchase from them anyway.');
    }

    const material = await this.materialRepository.findById(data.material_id);
    if (!material) throw new NotFoundError('Material');

    if (data.job_id) {
      const job = await this.jobRepository.findById(data.job_id);
      if (!job) throw new NotFoundError('Job');
    }

    let transactionStarted = false;
    try {
      await this.db.exec('BEGIN IMMEDIATE;');
      transactionStarted = true;

      const purchaseNumber = await this.purchaseRepository.getNextPurchaseNumber();

      const purchase = await this.purchaseRepository.create({
        purchase_number: purchaseNumber,
        partner_id: data.partner_id,
        material_id: data.material_id,
        job_id: data.job_id || null,
        gsm: data.gsm || null,
        size: data.size || null,
        quantity,
        rate,
        total_amount: Number((quantity * rate).toFixed(2)),
        remaining_quantity: quantity,
        purchase_date: data.purchase_date,
        notes: data.notes || null,
        created_by: userId || null
      });

      await this.db.prepare('UPDATE materials SET current_stock = current_stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(quantity, data.material_id);

      await this.db.exec('COMMIT;');
      transactionStarted = false;

      logger.info(`Material purchase recorded: ${purchase.purchase_number} (+${quantity} ${material.unit} of ${material.name})`);
      return purchase;
    } catch (error) {
      if (transactionStarted) {
        try { await this.db.exec('ROLLBACK;'); } catch (rollbackError) {
          logger.error('Failed to rollback material purchase transaction:', rollbackError);
        }
      }
      logger.error('Failed to create material purchase:', error);
      throw error;
    }
  }

  async getPurchase(id) {
    const purchase = await this.purchaseRepository.findById(id);
    if (!purchase) throw new NotFoundError('Material purchase');
    return purchase;
  }

  async getAllPurchases(options = {}) {
    return this.purchaseRepository.search(options);
  }

  async updatePurchase(id, data) {
    const purchase = await this.purchaseRepository.findById(id);
    if (!purchase) throw new NotFoundError('Material purchase');

    // Quantity/material changes would desync current_stock and any consumption
    // already linked to this batch, so only non-stock-affecting fields are editable.
    const updateData = {};
    if (data.gsm !== undefined) updateData.gsm = data.gsm;
    if (data.size !== undefined) updateData.size = data.size;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.job_id !== undefined) updateData.job_id = data.job_id;

    const updated = await this.purchaseRepository.update(id, updateData);
    logger.info(`Material purchase updated: ${id}`);
    return updated;
  }

  async deletePurchase(id) {
    const purchase = await this.purchaseRepository.findById(id);
    if (!purchase) throw new NotFoundError('Material purchase');

    if (Number(purchase.remaining_quantity) !== Number(purchase.quantity)) {
      throw new ValidationError('Cannot delete a purchase that already has consumption recorded against it');
    }

    let transactionStarted = false;
    try {
      await this.db.exec('BEGIN IMMEDIATE;');
      transactionStarted = true;

      await this.db.prepare('UPDATE materials SET current_stock = current_stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(purchase.quantity, purchase.material_id);
      await this.purchaseRepository.delete(id);

      await this.db.exec('COMMIT;');
      transactionStarted = false;

      logger.info(`Material purchase deleted: ${id}`);
      return true;
    } catch (error) {
      if (transactionStarted) {
        try { await this.db.exec('ROLLBACK;'); } catch (rollbackError) {
          logger.error('Failed to rollback material purchase deletion:', rollbackError);
        }
      }
      throw error;
    }
  }
}

export default MaterialPurchaseService;
