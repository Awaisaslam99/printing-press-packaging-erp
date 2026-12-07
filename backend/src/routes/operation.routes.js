import express from 'express';
import * as operationController from '../controllers/operation.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { operationSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(operationSchemas.create), operationController.createOperation);
router.get('/', authenticateToken, operationController.getAllOperations);
router.get('/active', authenticateToken, operationController.getActiveOperations);
router.get('/:id', authenticateToken, operationController.getOperation);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(operationSchemas.update), operationController.updateOperation);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), operationController.deleteOperation);

export default router;
