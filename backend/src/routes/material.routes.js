import express from 'express';
import * as materialController from '../controllers/material.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { materialSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(materialSchemas.create), materialController.createMaterial);
router.get('/', authenticateToken, materialController.getAllMaterials);
router.get('/low-stock', authenticateToken, materialController.getLowStockMaterials);
router.get('/category/:category', authenticateToken, materialController.getMaterialsByCategory);
router.get('/:id', authenticateToken, materialController.getMaterial);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(materialSchemas.update), materialController.updateMaterial);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), materialController.deleteMaterial);

export default router;
