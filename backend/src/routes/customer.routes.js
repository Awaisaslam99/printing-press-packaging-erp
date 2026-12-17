import express from 'express';
import * as customerController from '../controllers/customer.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { customerSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(customerSchemas.create), customerController.createCustomer);
router.get('/', authenticateToken, customerController.getAllCustomers);
router.get('/active', authenticateToken, customerController.getActiveCustomers);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), customerController.deleteCustomer);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(customerSchemas.update), customerController.updateCustomer);
router.get('/:id/invoices', authenticateToken, customerController.getCustomerInvoices);

export default router;
