import express from 'express';
import * as partnerController from '../controllers/partner.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { partnerSchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(partnerSchemas.create), partnerController.createPartner);
router.get('/', authenticateToken, partnerController.getAllPartners);
router.get('/:id', authenticateToken, partnerController.getPartner);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(partnerSchemas.update), partnerController.updatePartner);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), partnerController.deletePartner);

export default router;
