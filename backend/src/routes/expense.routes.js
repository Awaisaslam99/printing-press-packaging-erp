import express from 'express';
import * as expenseController from '../controllers/expense.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { expenseSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(expenseSchemas.create), expenseController.createExpense);
router.get('/', authenticateToken, expenseController.getAllExpenses);
router.get('/stats', authenticateToken, expenseController.getExpenseStats);
router.get('/pending', authenticateToken, authorize('admin', 'manager'), expenseController.getPendingExpenses);
router.get('/:id', authenticateToken, expenseController.getExpense);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(expenseSchemas.update), expenseController.updateExpense);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), expenseController.deleteExpense);
router.post('/:id/approve', authenticateToken, authorize('admin', 'manager'), expenseController.approveExpense);
router.post('/:id/reject', authenticateToken, authorize('admin', 'manager'), expenseController.rejectExpense);
router.patch('/:id/status', authenticateToken, authorize('admin', 'manager'), expenseController.updateExpenseStatus);
router.get('/category/:category', authenticateToken, expenseController.getExpensesByCategory);
router.get('/status/:status', authenticateToken, expenseController.getExpensesByStatus);

export default router;
