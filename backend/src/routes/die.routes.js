import express from 'express';
import * as dieController from '../controllers/die.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { dieSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(dieSchemas.create), dieController.createDie);
router.get('/', authenticateToken, dieController.getAllDies);
router.get('/active', authenticateToken, dieController.getActiveDies);
router.get('/:id', authenticateToken, dieController.getDie);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(dieSchemas.update), dieController.updateDie);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), dieController.deleteDie);

export default router;
