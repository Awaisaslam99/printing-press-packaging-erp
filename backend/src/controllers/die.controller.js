import { DieService } from '../services/die.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let dieService = null;

function getDieService() {
  if (!dieService) {
    dieService = new DieService();
  }
  return dieService;
}

export function createDie(req, res) {
  return (async () => {
    try {
      const die = await getDieService().createDie(req.validatedData || req.body);
      return res.status(201).json({ success: true, message: 'Die created successfully', data: die });
    } catch (error) {
      logger.error('Failed to create die:', error);
      return handleError(error, res);
    }
  })();
}

export function getDie(req, res) {
  return (async () => {
    try {
      const die = await getDieService().getDie(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Die retrieved successfully', data: die });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllDies(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const dies = await getDieService().getAllDies({ limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
      return res.status(200).json({ success: true, message: 'Dies retrieved successfully', data: dies });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getActiveDies(req, res) {
  return (async () => {
    try {
      const dies = await getDieService().getActiveDies();
      return res.status(200).json({ success: true, message: 'Active dies retrieved successfully', data: dies });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateDie(req, res) {
  return (async () => {
    try {
      const die = await getDieService().updateDie(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Die updated successfully', data: die });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteDie(req, res) {
  return (async () => {
    try {
      await getDieService().deleteDie(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Die deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
