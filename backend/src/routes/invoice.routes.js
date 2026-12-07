import express from 'express';
import * as invoiceController from '../controllers/invoice.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { invoiceSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(invoiceSchemas.create), invoiceController.createInvoice);
router.get('/', authenticateToken, invoiceController.getAllInvoices);
router.get('/outstanding', authenticateToken, invoiceController.getOutstandingInvoices);
router.get('/customer/:customerId', authenticateToken, invoiceController.getInvoicesByCustomer);
router.get('/:id', authenticateToken, invoiceController.getInvoice);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(invoiceSchemas.update), invoiceController.updateInvoice);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), invoiceController.deleteInvoice);

export default router;
