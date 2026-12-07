import express from 'express';
import * as operatorController from '../controllers/operator.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { operatorSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(operatorSchemas.create), operatorController.createOperator);
router.get('/', authenticateToken, operatorController.getAllOperators);
router.get('/active', authenticateToken, operatorController.getActiveOperators);
router.get('/:id', authenticateToken, operatorController.getOperator);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(operatorSchemas.update), operatorController.updateOperator);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), operatorController.deleteOperator);

export default router;
