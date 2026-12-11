import { OutsourcedTransactionService } from '../services/outsourced-transaction.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let outsourcedTransactionService = null;

function getOutsourcedTransactionService() {
  if (!outsourcedTransactionService) {
    outsourcedTransactionService = new OutsourcedTransactionService();
  }
  return outsourcedTransactionService;
}

export function createTransaction(req, res) {
  return (async () => {
    try {
      const transaction = await getOutsourcedTransactionService().createTransaction(req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Outsourced transaction recorded successfully', data: transaction });
    } catch (error) {
      logger.error('Failed to create outsourced transaction:', error);
      return handleError(error, res);
    }
  })();
}

export function getTransaction(req, res) {
  return (async () => {
    try {
      const transaction = await getOutsourcedTransactionService().getTransaction(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Outsourced transaction retrieved successfully', data: transaction });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getByJob(req, res) {
  return (async () => {
    try {
      const transactions = await getOutsourcedTransactionService().getByJob(parseInt(req.params.jobId, 10));
      return res.status(200).json({ success: true, message: 'Job outsourced transactions retrieved successfully', data: transactions });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllTransactions(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, partnerId, jobId, status } = req.query;
      const transactions = await getOutsourcedTransactionService().getAllTransactions({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        partnerId: partnerId ? parseInt(partnerId, 10) : null,
        jobId: jobId ? parseInt(jobId, 10) : null,
        status: status || ''
      });
      return res.status(200).json({ success: true, message: 'Outsourced transactions retrieved successfully', data: transactions });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateTransaction(req, res) {
  return (async () => {
    try {
      const transaction = await getOutsourcedTransactionService().updateTransaction(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Outsourced transaction updated successfully', data: transaction });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteTransaction(req, res) {
  return (async () => {
    try {
      await getOutsourcedTransactionService().deleteTransaction(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Outsourced transaction deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
