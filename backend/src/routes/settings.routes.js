import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { config } from '../config/environment.js';
import * as dbController from '../controllers/db-management.controller.js';

const router = Router();

router.use(authenticateToken);

const uploadsDir = path.join(config.database.backupPath, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  dest: uploadsDir,
  limits: {
    fileSize: 1024 * 1024 * 1024
  }
});

// Admin-only Database Control Panel
router.post('/db/reset', authorize('admin'), dbController.resetDatabase);
router.get('/db/reset/logs', authorize('admin'), dbController.getResetLogs);

router.get('/db/health', authorize('admin'), dbController.getDbHealth);
router.post('/db/optimize', authorize('admin'), dbController.optimizeDatabase);
router.get('/db/optimize/logs', authorize('admin'), dbController.listOptimizationLogs);

router.get('/db/backups', authorize('admin'), dbController.listBackups);
router.post('/db/backups', authorize('admin'), dbController.createManualBackup);
router.get('/db/backups/:id/download', authorize('admin'), dbController.downloadBackup);

router.get('/db/backup-settings', authorize('admin'), dbController.getBackupSettings);
router.put('/db/backup-settings', authorize('admin'), dbController.updateBackupSettings);

router.post('/db/restore', authorize('admin'), upload.single('file'), dbController.restoreDatabase);
router.get('/db/restore/logs', authorize('admin'), dbController.listRestoreLogs);

export default router;
