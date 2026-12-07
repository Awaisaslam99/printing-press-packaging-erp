import fs from 'fs';
import { handleError, ValidationError } from '../utils/errors.js';
import DatabaseAdminService from '../services/database-admin.service.js';
import DbBackupService from '../services/db-backup.service.js';
import { refreshBackupScheduler } from '../services/db-backup-scheduler.service.js';
import DbHealthService from '../services/db-health.service.js';
import DbOptimizationService from '../services/db-optimization.service.js';

const RESET_CONFIRMATION_TEXT = 'RESET DATABASE';
const RESTORE_CONFIRMATION_TEXT = 'RESTORE DATABASE';

export async function getResetLogs(req, res) {
  try {
    const limit = parseInt(req.query.limit || '20', 10);
    const offset = parseInt(req.query.offset || '0', 10);

    const service = new DatabaseAdminService();
    const logs = await service.getResetLogs({
      limit: Number.isFinite(limit) ? limit : 20,
      offset: Number.isFinite(offset) ? offset : 0
    });

    res.json({ success: true, message: 'Reset logs fetched', data: logs });
  } catch (error) {
    handleError(error, res);
  }
}

export async function resetDatabase(req, res) {
  try {
    const { mode, confirmationText, password } = req.body || {};

    const backupService = new DbBackupService();

    // Put the system into maintenance mode before snapshot + reset.
    // This prevents concurrent API requests from mutating the DB mid-reset.
    const { lockMaintenance, unlockMaintenance } = await import('../services/maintenance-state.service.js');
    lockMaintenance({
      message: 'Database reset in progress. Please try again in a moment.',
      userId: req.user?.userId,
      userEmail: req.user?.email
    });

    let preResetBackup = null;

    try {
      preResetBackup = await backupService.createBackup({
        kind: 'pre-reset',
        notes: `Auto backup before ${mode} reset by ${req.user?.email || 'unknown'}`,
        user: req.user
      });

      const service = new DatabaseAdminService();
      const result = await service.resetDatabase({
        mode,
        confirmationText,
        password,
        user: req.user,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });

      res.json({
        success: true,
        message: 'Database reset completed',
        data: { ...result, preResetBackupId: preResetBackup?.id }
      });
    } finally {
      unlockMaintenance();
    }
  } catch (error) {
    handleError(error, res);
  }
}

export async function listBackups(req, res) {
  try {
    const limit = parseInt(req.query.limit || '50', 10);
    const offset = parseInt(req.query.offset || '0', 10);

    const service = new DbBackupService();
    const backups = await service.listBackups({
      limit: Number.isFinite(limit) ? limit : 50,
      offset: Number.isFinite(offset) ? offset : 0
    });

    res.json({ success: true, message: 'Backups fetched', data: backups });
  } catch (error) {
    handleError(error, res);
  }
}

export async function createManualBackup(req, res) {
  try {
    const service = new DbBackupService();
    const backup = await service.createBackup({ kind: 'manual', notes: 'Manual backup', user: req.user });

    res.json({ success: true, message: 'Backup created', data: backup });
  } catch (error) {
    handleError(error, res);
  }
}

export async function downloadBackup(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) throw new ValidationError('Invalid backup id');

    const service = new DbBackupService();
    const backup = await service.getBackupById(id);

    if (!backup || !backup.file_path) {
      throw new ValidationError('Backup not found');
    }

    if (!fs.existsSync(backup.file_path)) {
      throw new ValidationError('Backup file missing on disk');
    }

    res.set('Cache-Control', 'no-store');

    return res.download(backup.file_path, backup.filename, (err) => {
      if (!err) return;

      // If the download fails mid-stream, make sure we don't crash and (when possible)
      // return a JSON error so the frontend can show a useful message.
      try {
        if (!res.headersSent) {
          return res.status(500).json({
            success: false,
            message: 'Failed to download backup file'
          });
        }
      } catch (_) {
        // ignore
      }
    });
  } catch (error) {
    handleError(error, res);
  }
}

export async function getBackupSettings(req, res) {
  try {
    const service = new DbBackupService();
    const settings = await service.getBackupSettings();
    res.json({ success: true, message: 'Backup settings fetched', data: settings });
  } catch (error) {
    handleError(error, res);
  }
}

export async function updateBackupSettings(req, res) {
  try {
    const service = new DbBackupService();
    const settings = await service.updateBackupSettings(req.body || {});
    await refreshBackupScheduler();

    res.json({ success: true, message: 'Backup settings updated', data: settings });
  } catch (error) {
    handleError(error, res);
  }
}

export async function restoreDatabase(req, res) {
  try {
    const { confirmationText, password, backupId } = req.body || {};

    if (confirmationText !== RESTORE_CONFIRMATION_TEXT) {
      throw new ValidationError(`Confirmation text must be exactly: ${RESTORE_CONFIRMATION_TEXT}`);
    }

    if (!password) {
      throw new ValidationError('Password is required');
    }

    const adminService = new DatabaseAdminService();
    await adminService.verifyAdminPassword({ user: req.user, password });

    const backupService = new DbBackupService();

    let backupFilePath = null;
    let resolvedBackupId = null;

    if (backupId) {
      const id = parseInt(backupId, 10);
      if (!Number.isFinite(id)) throw new ValidationError('Invalid backupId');
      const backup = await backupService.getBackupById(id);
      if (!backup) throw new ValidationError('Backup not found');
      backupFilePath = backup.file_path;
      resolvedBackupId = backup.id;
    } else if (req.file && req.file.path) {
      backupFilePath = req.file.path;
    } else {
      throw new ValidationError('No backup selected/uploaded');
    }

    try {
      const result = await backupService.restoreDatabaseFromFile({
        backupFilePath,
        backupId: resolvedBackupId,
        user: req.user,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });

      res.json({ success: true, message: 'Database restored', data: result });
    } finally {
      // If an upload was used, remove the temp file after restore.
      if (req.file && req.file.path) {
        try {
          fs.rmSync(req.file.path, { force: true });
        } catch (_) {
          // ignore
        }
      }
    }
  } catch (error) {
    handleError(error, res);
  }
}

export async function listRestoreLogs(req, res) {
  try {
    const limit = parseInt(req.query.limit || '50', 10);
    const offset = parseInt(req.query.offset || '0', 10);

    const service = new DbBackupService();
    const logs = await service.listRestoreLogs({
      limit: Number.isFinite(limit) ? limit : 50,
      offset: Number.isFinite(offset) ? offset : 0
    });

    res.json({ success: true, message: 'Restore logs fetched', data: logs });
  } catch (error) {
    handleError(error, res);
  }
}

export async function getDbHealth(req, res) {
  try {
    const service = new DbHealthService();
    const health = await service.getHealth();
    res.json({ success: true, message: 'Database health fetched', data: health });
  } catch (error) {
    handleError(error, res);
  }
}

export async function listOptimizationLogs(req, res) {
  try {
    const limit = parseInt(req.query.limit || '20', 10);
    const offset = parseInt(req.query.offset || '0', 10);

    const service = new DbOptimizationService();
    const logs = await service.listOptimizationLogs({
      limit: Number.isFinite(limit) ? limit : 20,
      offset: Number.isFinite(offset) ? offset : 0
    });

    res.json({ success: true, message: 'Optimization logs fetched', data: logs });
  } catch (error) {
    handleError(error, res);
  }
}

export async function optimizeDatabase(req, res) {
  try {
    const includeAnalyze = (req.body?.includeAnalyze ?? true) === true || (req.body?.includeAnalyze ?? true) === 1;

    const service = new DbOptimizationService();
    const result = await service.optimize({
      includeAnalyze,
      user: req.user,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ success: true, message: 'Database optimization completed', data: result });
  } catch (error) {
    if (error instanceof ValidationError) {
      handleError(error, res);
      return;
    }
    handleError(error, res);
  }
}
