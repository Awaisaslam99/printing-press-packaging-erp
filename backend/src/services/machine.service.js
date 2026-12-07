import { MachineRepository } from '../repositories/machine.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class MachineService {
  constructor() {
    this.machineRepository = new MachineRepository();
  }

  async createMachine(data) {
    if (!data || !data.name) {
      throw new ValidationError('Machine name is required');
    }

    const machine = await this.machineRepository.create({
      name: data.name,
      machine_type: data.machine_type || null,
      status: data.status || 'active',
      notes: data.notes || null
    });

    logger.info(`Machine created: ${machine.name}`);
    return machine;
  }

  async getMachine(machineId) {
    const machine = await this.machineRepository.findById(machineId);
    if (!machine) {
      throw new NotFoundError('Machine');
    }
    return machine;
  }

  async getAllMachines(options = {}) {
    return this.machineRepository.findAll(options);
  }

  async getActiveMachines() {
    return this.machineRepository.findActive();
  }

  async updateMachine(machineId, data) {
    const machine = await this.machineRepository.findById(machineId);
    if (!machine) {
      throw new NotFoundError('Machine');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.machine_type !== undefined) updateData.machine_type = data.machine_type;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.machineRepository.update(machineId, updateData);
    logger.info(`Machine updated: ${machineId}`);
    return updated;
  }

  async deleteMachine(machineId) {
    const machine = await this.machineRepository.findById(machineId);
    if (!machine) {
      throw new NotFoundError('Machine');
    }

    await this.machineRepository.delete(machineId);
    logger.info(`Machine deleted: ${machineId}`);
    return true;
  }
}

export default MachineService;
