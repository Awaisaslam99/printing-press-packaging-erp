import express from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { paymentSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(paymentSchemas.create), paymentController.recordPayment);
router.get('/', authenticateToken, paymentController.getAllPayments);
router.get('/statistics', authenticateToken, paymentController.getPaymentStatistics);
router.get('/unreconciled', authenticateToken, authorize('admin', 'accountant'), paymentController.getUnreconciledPayments);
router.get('/invoice/:invoiceId', authenticateToken, paymentController.getPaymentsByInvoice);
router.get('/customer/:customerId', authenticateToken, paymentController.getPaymentsByCustomer);
router.get('/:id', authenticateToken, paymentController.getPayment);
router.put('/:id', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(paymentSchemas.update), paymentController.updatePayment);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), paymentController.deletePayment);
router.post('/:id/reconcile', authenticateToken, authorize('admin', 'accountant'), paymentController.reconcilePayment);

export default router;
