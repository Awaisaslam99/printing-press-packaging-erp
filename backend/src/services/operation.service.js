import { OperationRepository } from '../repositories/operation.repository.js';
import { NotFoundError, ValidationError, ConflictError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class OperationService {
  constructor() {
    this.operationRepository = new OperationRepository();
  }

  async createOperation(data) {
    if (!data || !data.name) {
      throw new ValidationError('Operation name is required');
    }

    const existing = await this.operationRepository.findByName(data.name);
    if (existing) {
      throw new ConflictError('An operation with this name already exists');
    }

    const operation = await this.operationRepository.create({
      name: data.name,
      requires_die: data.requires_die ? 1 : 0,
      sort_order: data.sort_order || 0,
      is_active: data.is_active === false ? 0 : 1,
      cost_rate: Number(data.cost_rate || 0)
    });

    logger.info(`Operation created: ${operation.name}`);
    return operation;
  }

  async getOperation(operationId) {
    const operation = await this.operationRepository.findById(operationId);
    if (!operation) {
      throw new NotFoundError('Operation');
    }
    return operation;
  }

  async getAllOperations(options = {}) {
    return this.operationRepository.findAll(options);
  }

  async getActiveOperations() {
    return this.operationRepository.findActive();
  }

  async updateOperation(operationId, data) {
    const operation = await this.operationRepository.findById(operationId);
    if (!operation) {
      throw new NotFoundError('Operation');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.requires_die !== undefined) updateData.requires_die = data.requires_die ? 1 : 0;
    if (data.sort_order !== undefined) updateData.sort_order = data.sort_order;
    if (data.is_active !== undefined) updateData.is_active = data.is_active ? 1 : 0;
    if (data.cost_rate !== undefined) updateData.cost_rate = Number(data.cost_rate);

    const updated = await this.operationRepository.update(operationId, updateData);
    logger.info(`Operation updated: ${operationId}`);
    return updated;
  }

  async deleteOperation(operationId) {
    const operation = await this.operationRepository.findById(operationId);
    if (!operation) {
      throw new NotFoundError('Operation');
    }

    await this.operationRepository.delete(operationId);
    logger.info(`Operation deleted: ${operationId}`);
    return true;
  }
}

export default OperationService;
