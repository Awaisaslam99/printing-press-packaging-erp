import { MaterialConsumptionService } from '../services/material-consumption.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let materialConsumptionService = null;

function getMaterialConsumptionService() {
  if (!materialConsumptionService) {
    materialConsumptionService = new MaterialConsumptionService();
  }
  return materialConsumptionService;
}

export function createConsumption(req, res) {
  return (async () => {
    try {
      const consumption = await getMaterialConsumptionService().createConsumption(req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Material consumption recorded successfully', data: consumption });
    } catch (error) {
      logger.error('Failed to create material consumption:', error);
      return handleError(error, res);
    }
  })();
}

export function getConsumption(req, res) {
  return (async () => {
    try {
      const consumption = await getMaterialConsumptionService().getConsumption(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Material consumption retrieved successfully', data: consumption });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getByJob(req, res) {
  return (async () => {
    try {
      const consumption = await getMaterialConsumptionService().getByJob(parseInt(req.params.jobId, 10));
      return res.status(200).json({ success: true, message: 'Job material consumption retrieved successfully', data: consumption });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllConsumption(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, materialId, jobId } = req.query;
      const consumption = await getMaterialConsumptionService().getAllConsumption({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        materialId: materialId ? parseInt(materialId, 10) : null,
        jobId: jobId ? parseInt(jobId, 10) : null
      });
      return res.status(200).json({ success: true, message: 'Material consumption retrieved successfully', data: consumption });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteConsumption(req, res) {
  return (async () => {
    try {
      await getMaterialConsumptionService().deleteConsumption(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Material consumption deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
