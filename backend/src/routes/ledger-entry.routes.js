import express from 'express';
import * as ledgerEntryController from '../controllers/ledger-entry.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { ledgerEntrySchemas } from '../validators/schemas.js';

const router = express.Router();

router.post('/', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(ledgerEntrySchemas.create), ledgerEntryController.createEntry);
router.get('/', authenticateToken, ledgerEntryController.getAllEntries);
router.get('/:id', authenticateToken, ledgerEntryController.getEntry);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), ledgerEntryController.deleteEntry);

export default router;
