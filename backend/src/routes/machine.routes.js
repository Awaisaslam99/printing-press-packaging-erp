import express from 'express';
import * as machineController from '../controllers/machine.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { machineSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(machineSchemas.create), machineController.createMachine);
router.get('/', authenticateToken, machineController.getAllMachines);
router.get('/active', authenticateToken, machineController.getActiveMachines);
router.get('/:id', authenticateToken, machineController.getMachine);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(machineSchemas.update), machineController.updateMachine);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), machineController.deleteMachine);

export default router;
