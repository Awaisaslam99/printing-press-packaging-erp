import { MaterialConsumptionRepository } from '../repositories/material-consumption.repository.js';
import { MaterialPurchaseRepository } from '../repositories/material-purchase.repository.js';
import { MaterialRepository } from '../repositories/material.repository.js';
import { JobRepository } from '../repositories/job.repository.js';
import { getDatabase } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class MaterialConsumptionService {
  constructor() {
    this.db = getDatabase();
    this.consumptionRepository = new MaterialConsumptionRepository();
    this.purchaseRepository = new MaterialPurchaseRepository();
    this.materialRepository = new MaterialRepository();
    this.jobRepository = new JobRepository();
  }

  // Net stock impact of one consumption entry: material actually used, minus
  // whatever came back unused. Wastage is informational (it's part of what
  // was used, already netted out of the material) and doesn't move stock again.
  _netConsumed(data) {
    return Number(data.quantity_used || 0) - Number(data.quantity_returned || 0);
  }

  async createConsumption(data, userId) {
    if (!data || !data.job_id || !data.material_id || !data.consumption_date) {
      throw new ValidationError('Job, material and consumption date are required');
    }

    const job = await this.jobRepository.findById(data.job_id);
    if (!job) throw new NotFoundError('Job');

    const material = await this.materialRepository.findById(data.material_id);
    if (!material) throw new NotFoundError('Material');

    let purchase = null;
    if (data.purchase_id) {
      purchase = await this.purchaseRepository.findById(data.purchase_id);
      if (!purchase) throw new NotFoundError('Material purchase');
      if (purchase.material_id !== data.material_id) {
        throw new ValidationError('That purchase batch is for a different material');
      }
    }

    const quantityUsed = Number(data.quantity_used || 0);
    const quantityReturned = Number(data.quantity_returned || 0);
    const quantityWastage = Number(data.quantity_wastage || 0);
    if (quantityUsed < 0 || quantityReturned < 0 || quantityWastage < 0) {
      throw new ValidationError('Quantities cannot be negative');
    }
    if (quantityReturned > quantityUsed) {
      throw new ValidationError('Returned quantity cannot exceed quantity used');
    }

    const netConsumed = this._netConsumed({ quantity_used: quantityUsed, quantity_returned: quantityReturned });

    if (purchase && netConsumed > Number(purchase.remaining_quantity)) {
      throw new ValidationError(`Only ${purchase.remaining_quantity} ${material.unit} remaining in batch ${purchase.purchase_number}`);
    }
    if (netConsumed > Number(material.current_stock)) {
      throw new ValidationError(`Only ${material.current_stock} ${material.unit} of ${material.name} in stock`);
    }

    let transactionStarted = false;
    try {
      await this.db.exec('BEGIN IMMEDIATE;');
      transactionStarted = true;

      const consumption = await this.consumptionRepository.create({
        job_id: data.job_id,
        material_id: data.material_id,
        purchase_id: data.purchase_id || null,
        quantity_used: quantityUsed,
        quantity_returned: quantityReturned,
        quantity_wastage: quantityWastage,
        consumption_date: data.consumption_date,
        notes: data.notes || null,
        created_by: userId || null
      });

      await this.db.prepare('UPDATE materials SET current_stock = current_stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(netConsumed, data.material_id);

      if (purchase) {
        await this.db.prepare('UPDATE material_purchases SET remaining_quantity = remaining_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(netConsumed, purchase.id);
      }

      await this.db.exec('COMMIT;');
      transactionStarted = false;

      logger.info(`Material consumption recorded: job ${job.job_number}, ${netConsumed} ${material.unit} of ${material.name}`);
      return consumption;
    } catch (error) {
      if (transactionStarted) {
        try { await this.db.exec('ROLLBACK;'); } catch (rollbackError) {
          logger.error('Failed to rollback material consumption transaction:', rollbackError);
        }
      }
      logger.error('Failed to create material consumption:', error);
      throw error;
    }
  }

  async getConsumption(id) {
    const consumption = await this.consumptionRepository.findById(id);
    if (!consumption) throw new NotFoundError('Material consumption');
    return consumption;
  }

  async getByJob(jobId) {
    return this.consumptionRepository.findByJob(jobId);
  }

  async getAllConsumption(options = {}) {
    return this.consumptionRepository.search(options);
  }

  // Reverses the stock/batch impact before soft-deleting, so current_stock
  // and the purchase batch's remaining_quantity stay accurate.
  async deleteConsumption(id) {
    const consumption = await this.consumptionRepository.findById(id);
    if (!consumption) throw new NotFoundError('Material consumption');

    const netConsumed = this._netConsumed(consumption);

    let transactionStarted = false;
    try {
      await this.db.exec('BEGIN IMMEDIATE;');
      transactionStarted = true;

      await this.db.prepare('UPDATE materials SET current_stock = current_stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(netConsumed, consumption.material_id);

      if (consumption.purchase_id) {
        await this.db.prepare('UPDATE material_purchases SET remaining_quantity = remaining_quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(netConsumed, consumption.purchase_id);
      }

      await this.consumptionRepository.delete(id);

      await this.db.exec('COMMIT;');
      transactionStarted = false;

      logger.info(`Material consumption deleted: ${id}`);
      return true;
    } catch (error) {
      if (transactionStarted) {
        try { await this.db.exec('ROLLBACK;'); } catch (rollbackError) {
          logger.error('Failed to rollback material consumption deletion:', rollbackError);
        }
      }
      throw error;
    }
  }
}

export default MaterialConsumptionService;
