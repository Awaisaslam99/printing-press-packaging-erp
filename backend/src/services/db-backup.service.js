import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sqlite3 from 'sqlite3';
import { config } from '../config/environment.js';
import { getDatabase, backupDatabaseTo, closeDatabase, initializeDatabase, runMigrations } from '../config/database.js';
import logger from '../config/logger.js';
import { ValidationError, DatabaseError } from '../utils/errors.js';
import { lockMaintenance, unlockMaintenance } from './maintenance-state.service.js';

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function safeTimestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function fileSha256(filePath) {
  const hash = crypto.createHash('sha256');
  const data = fs.readFileSync(filePath);
  hash.update(data);
  return hash.digest('hex');
}

function readSqliteHeaderOk(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(16);
    fs.readSync(fd, buf, 0, 16, 0);
    return buf.toString('utf8') === 'SQLite format 3\u0000';
  } finally {
    fs.closeSync(fd);
  }
}

async function copyFileWithRetries(src, dest, { attempts = 5, delayMs = 250 } = {}) {
  let lastError = null;

  for (let i = 0; i < attempts; i++) {
    try {
      fs.copyFileSync(src, dest);
      return;
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  throw lastError;
}

async function integrityCheck(filePath) {
  return await new Promise((resolve, reject) => {
    const db = new sqlite3.Database(filePath, sqlite3.OPEN_READONLY, (err) => {
      if (err) return reject(err);

      db.get('PRAGMA integrity_check;', [], (err2, row) => {
        db.close(() => {
          if (err2) return reject(err2);
          const result = row ? Object.values(row)[0] : null;
          resolve(result === 'ok');
        });
      });
    });
  });
}

export class DbBackupService {
  constructor() {
    this.db = getDatabase();
  }

  async listBackups({ limit = 50, offset = 0 } = {}) {
    const stmt = this.db.prepare(
      `SELECT id, filename, file_path, kind, size_bytes, checksum_sha256, status, notes, created_by_user_id, created_by_user_email, created_at
       FROM db_backups
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`
    );

    return await stmt.all(limit, offset);
  }

  async getBackupById(id) {
    const stmt = this.db.prepare(
      `SELECT * FROM db_backups WHERE id = ? LIMIT 1`
    );
    return await stmt.get(id);
  }

  async createBackup({ kind = 'manual', notes = null, user } = {}) {
    ensureDir(config.database.backupPath);

    const timestamp = safeTimestamp();
    const filename = `accounting_${timestamp}.db`;
    const backupPath = path.join(config.database.backupPath, filename);

    try {
      await backupDatabaseTo(backupPath);

      const stat = fs.statSync(backupPath);
      const checksum = fileSha256(backupPath);

      const insert = this.db.prepare(
        `INSERT INTO db_backups (
          filename,
          file_path,
          kind,
          size_bytes,
          checksum_sha256,
          status,
          notes,
          created_by_user_id,
          created_by_user_email
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const result = await insert.run(
        filename,
        backupPath,
        kind,
        stat.size,
        checksum,
        'available',
        notes,
        user?.userId ?? null,
        user?.email ?? null
      );

      const row = await this.getBackupById(result.lastInsertRowid);
      logger.info(`DB backup created: ${backupPath} kind=${kind}`);
      return row;
    } catch (error) {
      logger.error('Failed to create DB backup:', error);
      throw new DatabaseError('Failed to create database backup');
    }
  }

  async validateBackupFile(filePath) {
    if (!filePath || typeof filePath !== 'string') {
      throw new ValidationError('Invalid backup file path');
    }

    if (!fs.existsSync(filePath)) {
      throw new ValidationError('Backup file not found');
    }

    if (!readSqliteHeaderOk(filePath)) {
      return { ok: false, reason: 'File is not a valid SQLite database' };
    }

    try {
      const ok = await integrityCheck(filePath);
      return { ok, reason: ok ? null : 'SQLite integrity_check failed' };
    } catch (error) {
      return { ok: false, reason: error.message };
    }
  }

  async getBackupSettings() {
    const stmt = this.db.prepare('SELECT * FROM db_backup_settings WHERE id = 1');
    return await stmt.get();
  }

  async updateBackupSettings({ enabled, frequency, hour, minute, day_of_week, retention_count } = {}) {
    const validFrequency = ['daily', 'weekly'];

    if (frequency && !validFrequency.includes(frequency)) {
      throw new ValidationError('Invalid frequency');
    }

    const update = this.db.prepare(
      `UPDATE db_backup_settings
       SET enabled = COALESCE(?, enabled),
           frequency = COALESCE(?, frequency),
           hour = COALESCE(?, hour),
           minute = COALESCE(?, minute),
           day_of_week = COALESCE(?, day_of_week),
           retention_count = COALESCE(?, retention_count),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`
    );

    await update.run(
      enabled === undefined ? null : enabled ? 1 : 0,
      frequency ?? null,
      hour === undefined ? null : hour,
      minute === undefined ? null : minute,
      day_of_week === undefined ? null : day_of_week,
      retention_count === undefined ? null : retention_count
    );

    return await this.getBackupSettings();
  }

  async createRestoreLog({ backupId, sourceFilename, user, ipAddress, userAgent }) {
    const stmt = this.db.prepare(
      `INSERT INTO db_restore_logs (
        backup_id,
        source_filename,
        initiated_by_user_id,
        initiated_by_user_email,
        ip_address,
        user_agent
      ) VALUES (?, ?, ?, ?, ?, ?)`
    );

    const result = await stmt.run(
      backupId ?? null,
      sourceFilename ?? null,
      user?.userId ?? null,
      user?.email ?? null,
      ipAddress ?? null,
      userAgent ?? null
    );

    return result.lastInsertRowid;
  }

  async markRestoreLogCompleted({ id, success, errorMessage, details }) {
    const stmt = this.db.prepare(
      `UPDATE db_restore_logs
       SET completed_at = CURRENT_TIMESTAMP,
           success = ?,
           error_message = ?,
           details = ?
       WHERE id = ?`
    );

    await stmt.run(success ? 1 : 0, errorMessage ?? null, details ?? null, id);
  }

  async listRestoreLogs({ limit = 50, offset = 0 } = {}) {
    const stmt = this.db.prepare(
      `SELECT * FROM db_restore_logs ORDER BY started_at DESC LIMIT ? OFFSET ?`
    );
    return await stmt.all(limit, offset);
  }

  async restoreDatabaseFromFile({ backupFilePath, backupId, user, ipAddress, userAgent } = {}) {
    if (!backupFilePath) {
      throw new ValidationError('Backup file path is required');
    }

    const validation = await this.validateBackupFile(backupFilePath);
    if (!validation.ok) {
      throw new ValidationError(`Backup validation failed: ${validation.reason || 'Invalid backup'}`);
    }

    const restoreLogId = await this.createRestoreLog({
      backupId,
      sourceFilename: path.basename(backupFilePath),
      user,
      ipAddress,
      userAgent
    });

    lockMaintenance({
      message: 'Database restore in progress. Please try again in a moment.',
      userId: user?.userId,
      userEmail: user?.email
    });

    try {
      const preRestoreBackup = await this.createBackup({
        kind: 'pre-restore',
        notes: `Auto backup before restore by ${user?.email || 'unknown'}`,
        user
      });

      await closeDatabase();

      const dbPath = config.database.path;

      const walPath = `${dbPath}-wal`;
      const shmPath = `${dbPath}-shm`;

      if (fs.existsSync(walPath)) fs.rmSync(walPath, { force: true });
      if (fs.existsSync(shmPath)) fs.rmSync(shmPath, { force: true });

      ensureDir(path.dirname(dbPath));
      await copyFileWithRetries(backupFilePath, dbPath);

      await initializeDatabase();
      await runMigrations();

      await this.markRestoreLogCompleted({
        id: restoreLogId,
        success: true,
        details: JSON.stringify({
          restoredFrom: backupFilePath,
          preRestoreBackupId: preRestoreBackup?.id
        })
      });

      return {
        success: true,
        restoreLogId,
        preRestoreBackupId: preRestoreBackup?.id
      };
    } catch (error) {
      logger.error('Database restore failed:', error);

      try {
        await this.markRestoreLogCompleted({
          id: restoreLogId,
          success: false,
          errorMessage: error.message
        });
      } catch (_) {
        // ignore
      }

      throw error;
    } finally {
      unlockMaintenance();
    }
  }
}

export default DbBackupService;
