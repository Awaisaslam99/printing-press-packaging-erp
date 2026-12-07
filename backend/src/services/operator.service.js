import { OperatorRepository } from '../repositories/operator.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class OperatorService {
  constructor() {
    this.operatorRepository = new OperatorRepository();
  }

  async createOperator(data) {
    if (!data || !data.name) {
      throw new ValidationError('Operator name is required');
    }

    const operator = await this.operatorRepository.create({
      name: data.name,
      phone: data.phone || null,
      status: data.status || 'active',
      notes: data.notes || null
    });

    logger.info(`Operator created: ${operator.name}`);
    return operator;
  }

  async getOperator(operatorId) {
    const operator = await this.operatorRepository.findById(operatorId);
    if (!operator) {
      throw new NotFoundError('Operator');
    }
    return operator;
  }

  async getAllOperators(options = {}) {
    return this.operatorRepository.findAll(options);
  }

  async getActiveOperators() {
    return this.operatorRepository.findActive();
  }

  async updateOperator(operatorId, data) {
    const operator = await this.operatorRepository.findById(operatorId);
    if (!operator) {
      throw new NotFoundError('Operator');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.operatorRepository.update(operatorId, updateData);
    logger.info(`Operator updated: ${operatorId}`);
    return updated;
  }

  async deleteOperator(operatorId) {
    const operator = await this.operatorRepository.findById(operatorId);
    if (!operator) {
      throw new NotFoundError('Operator');
    }

    await this.operatorRepository.delete(operatorId);
    logger.info(`Operator deleted: ${operatorId}`);
    return true;
  }
}

export default OperatorService;
