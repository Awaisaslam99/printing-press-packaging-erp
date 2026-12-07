import { DieRepository } from '../repositories/die.repository.js';
import { NotFoundError, ValidationError, ConflictError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class DieService {
  constructor() {
    this.dieRepository = new DieRepository();
  }

  async createDie(data) {
    if (!data || !data.die_number) {
      throw new ValidationError('Die number is required');
    }

    const existing = await this.dieRepository.findByNumber(data.die_number);
    if (existing) {
      throw new ConflictError('A die with this number already exists');
    }

    const die = await this.dieRepository.create({
      die_number: data.die_number,
      die_type: data.die_type || null,
      status: data.status || 'active',
      notes: data.notes || null
    });

    logger.info(`Die created: ${die.die_number}`);
    return die;
  }

  async getDie(dieId) {
    const die = await this.dieRepository.findById(dieId);
    if (!die) {
      throw new NotFoundError('Die');
    }
    return die;
  }

  async getAllDies(options = {}) {
    return this.dieRepository.findAll(options);
  }

  async getActiveDies() {
    return this.dieRepository.findActive();
  }

  async updateDie(dieId, data) {
    const die = await this.dieRepository.findById(dieId);
    if (!die) {
      throw new NotFoundError('Die');
    }

    const updateData = {};
    if (data.die_number !== undefined) updateData.die_number = data.die_number;
    if (data.die_type !== undefined) updateData.die_type = data.die_type;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.dieRepository.update(dieId, updateData);
    logger.info(`Die updated: ${dieId}`);
    return updated;
  }

  async deleteDie(dieId) {
    const die = await this.dieRepository.findById(dieId);
    if (!die) {
      throw new NotFoundError('Die');
    }

    await this.dieRepository.delete(dieId);
    logger.info(`Die deleted: ${dieId}`);
    return true;
  }
}

export default DieService;
