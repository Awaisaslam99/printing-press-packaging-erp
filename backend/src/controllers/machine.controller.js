import { MachineService } from '../services/machine.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let machineService = null;

function getMachineService() {
  if (!machineService) {
    machineService = new MachineService();
  }
  return machineService;
}

export function createMachine(req, res) {
  return (async () => {
    try {
      const machine = await getMachineService().createMachine(req.validatedData || req.body);
      return res.status(201).json({ success: true, message: 'Machine created successfully', data: machine });
    } catch (error) {
      logger.error('Failed to create machine:', error);
      return handleError(error, res);
    }
  })();
}

export function getMachine(req, res) {
  return (async () => {
    try {
      const machine = await getMachineService().getMachine(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Machine retrieved successfully', data: machine });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllMachines(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const machines = await getMachineService().getAllMachines({ limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
      return res.status(200).json({ success: true, message: 'Machines retrieved successfully', data: machines });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getActiveMachines(req, res) {
  return (async () => {
    try {
      const machines = await getMachineService().getActiveMachines();
      return res.status(200).json({ success: true, message: 'Active machines retrieved successfully', data: machines });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateMachine(req, res) {
  return (async () => {
    try {
      const machine = await getMachineService().updateMachine(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Machine updated successfully', data: machine });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteMachine(req, res) {
  return (async () => {
    try {
      await getMachineService().deleteMachine(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Machine deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
