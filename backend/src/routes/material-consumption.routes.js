import express from 'express';
import * as consumptionController from '../controllers/material-consumption.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { materialConsumptionSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(materialConsumptionSchemas.create), consumptionController.createConsumption);
router.get('/', authenticateToken, consumptionController.getAllConsumption);
router.get('/job/:jobId', authenticateToken, consumptionController.getByJob);
router.get('/:id', authenticateToken, consumptionController.getConsumption);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), consumptionController.deleteConsumption);

export default router;
