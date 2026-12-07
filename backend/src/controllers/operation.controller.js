import { OperationService } from '../services/operation.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let operationService = null;

function getOperationService() {
  if (!operationService) {
    operationService = new OperationService();
  }
  return operationService;
}

export function createOperation(req, res) {
  return (async () => {
    try {
      const operation = await getOperationService().createOperation(req.validatedData || req.body);
      return res.status(201).json({ success: true, message: 'Operation created successfully', data: operation });
    } catch (error) {
      logger.error('Failed to create operation:', error);
      return handleError(error, res);
    }
  })();
}

export function getOperation(req, res) {
  return (async () => {
    try {
      const operation = await getOperationService().getOperation(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Operation retrieved successfully', data: operation });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllOperations(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const operations = await getOperationService().getAllOperations({ limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
      return res.status(200).json({ success: true, message: 'Operations retrieved successfully', data: operations });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getActiveOperations(req, res) {
  return (async () => {
    try {
      const operations = await getOperationService().getActiveOperations();
      return res.status(200).json({ success: true, message: 'Active operations retrieved successfully', data: operations });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateOperation(req, res) {
  return (async () => {
    try {
      const operation = await getOperationService().updateOperation(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Operation updated successfully', data: operation });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteOperation(req, res) {
  return (async () => {
    try {
      await getOperationService().deleteOperation(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Operation deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
