import { OperatorService } from '../services/operator.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let operatorService = null;

function getOperatorService() {
  if (!operatorService) {
    operatorService = new OperatorService();
  }
  return operatorService;
}

export function createOperator(req, res) {
  return (async () => {
    try {
      const operator = await getOperatorService().createOperator(req.validatedData || req.body);
      return res.status(201).json({ success: true, message: 'Operator created successfully', data: operator });
    } catch (error) {
      logger.error('Failed to create operator:', error);
      return handleError(error, res);
    }
  })();
}

export function getOperator(req, res) {
  return (async () => {
    try {
      const operator = await getOperatorService().getOperator(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Operator retrieved successfully', data: operator });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllOperators(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const operators = await getOperatorService().getAllOperators({ limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
      return res.status(200).json({ success: true, message: 'Operators retrieved successfully', data: operators });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getActiveOperators(req, res) {
  return (async () => {
    try {
      const operators = await getOperatorService().getActiveOperators();
      return res.status(200).json({ success: true, message: 'Active operators retrieved successfully', data: operators });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateOperator(req, res) {
  return (async () => {
    try {
      const operator = await getOperatorService().updateOperator(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Operator updated successfully', data: operator });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteOperator(req, res) {
  return (async () => {
    try {
      await getOperatorService().deleteOperator(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Operator deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
