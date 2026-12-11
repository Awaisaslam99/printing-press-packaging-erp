import express from 'express';
import * as transactionController from '../controllers/outsourced-transaction.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { outsourcedTransactionSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(outsourcedTransactionSchemas.create), transactionController.createTransaction);
router.get('/', authenticateToken, transactionController.getAllTransactions);
router.get('/job/:jobId', authenticateToken, transactionController.getByJob);
router.get('/:id', authenticateToken, transactionController.getTransaction);
router.put('/:id', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(outsourcedTransactionSchemas.update), transactionController.updateTransaction);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), transactionController.deleteTransaction);

export default router;
