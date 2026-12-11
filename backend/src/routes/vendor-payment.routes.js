import express from 'express';
import * as vendorPaymentController from '../controllers/vendor-payment.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { vendorPaymentSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(vendorPaymentSchemas.create), vendorPaymentController.createPayment);
router.get('/', authenticateToken, vendorPaymentController.getAllPayments);
router.get('/:id', authenticateToken, vendorPaymentController.getPayment);
router.put('/:id', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(vendorPaymentSchemas.update), vendorPaymentController.updatePayment);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), vendorPaymentController.deletePayment);

export default router;
