import express from 'express';
import * as purchaseController from '../controllers/material-purchase.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { materialPurchaseSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(materialPurchaseSchemas.create), purchaseController.createPurchase);
router.get('/', authenticateToken, purchaseController.getAllPurchases);
router.get('/:id', authenticateToken, purchaseController.getPurchase);
router.put('/:id', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(materialPurchaseSchemas.update), purchaseController.updatePurchase);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), purchaseController.deletePurchase);

export default router;
