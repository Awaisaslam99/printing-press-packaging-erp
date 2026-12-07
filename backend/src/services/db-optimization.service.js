import fs from 'fs';
import { config } from '../config/environment.js';
import { closeDatabase, getDatabase, initializeDatabase, runMigrations } from '../config/database.js';

function getDbFileSizeBytes() {
  try {
    if (!fs.existsSync(config.database.path)) return 0;
    return fs.statSync(config.database.path).size || 0;
  } catch {
    return 0;
  }
}

export default class DbOptimizationService {
  async ensureTables() {
    const database = getDatabase();
    await database.exec(`
      CREATE TABLE IF NOT EXISTS db_optimization_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          operation TEXT NOT NULL,
          include_analyze BOOLEAN NOT NULL DEFAULT 0,
          size_before_bytes INTEGER,
          size_after_bytes INTEGER,
          initiated_by_user_id INTEGER,
          initiated_by_user_email TEXT,
          ip_address VARCHAR(45),
          user_agent TEXT,
          started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          completed_at DATETIME,
          success BOOLEAN,
          error_message TEXT,
          details TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_db_optimization_logs_started_at ON db_optimization_logs(started_at);
      CREATE INDEX IF NOT EXISTS idx_db_optimization_logs_success ON db_optimization_logs(success);
    `);
  }

  async listOptimizationLogs({ limit = 20, offset = 0 } = {}) {
    await this.ensureTables();
    const database = getDatabase();
    return await database
      .prepare(
        'SELECT * FROM db_optimization_logs ORDER BY started_at DESC LIMIT ? OFFSET ?'
      )
      .all(limit, offset);
  }

  async createOptimizationLogStarted({ operation, includeAnalyze, user, ipAddress, userAgent, sizeBeforeBytes }) {
    await this.ensureTables();
    const database = getDatabase();
    const result = await database
      .prepare(
        `INSERT INTO db_optimization_logs (
          operation,
          include_analyze,
          size_before_bytes,
          initiated_by_user_id,
          initiated_by_user_email,
          ip_address,
          user_agent,
          success
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`
      )
      .run(
        operation,
        includeAnalyze ? 1 : 0,
        sizeBeforeBytes ?? null,
        user?.userId ?? null,
        user?.email ?? null,
        ipAddress ?? null,
        userAgent ?? null
      );

    return result.lastInsertRowid;
  }

  async markOptimizationLogCompleted({ id, success, errorMessage, sizeAfterBytes, details }) {
    const database = getDatabase();
    await database
      .prepare(
        `UPDATE db_optimization_logs
         SET completed_at = CURRENT_TIMESTAMP,
             success = ?,
             error_message = ?,
             size_after_bytes = ?,
             details = ?
         WHERE id = ?`
      )
      .run(success ? 1 : 0, errorMessage ?? null, sizeAfterBytes ?? null, details ?? null, id);
  }

  async optimize({ includeAnalyze = true, user, ipAddress, userAgent } = {}) {
    await this.ensureTables();
    const { lockMaintenance, unlockMaintenance } = await import('./maintenance-state.service.js');

    lockMaintenance({
      message: 'Database optimization in progress. Please try again in a moment.',
      userId: user?.userId,
      userEmail: user?.email
    });

    const operation = includeAnalyze ? 'VACUUM+ANALYZE' : 'VACUUM';
    const sizeBeforeBytes = getDbFileSizeBytes();
    const logId = await this.createOptimizationLogStarted({
      operation,
      includeAnalyze,
      user,
      ipAddress,
      userAgent,
      sizeBeforeBytes
    });

    try {
      // Close and re-open to reduce chance of SQLITE_BUSY (VACUUM wants exclusive).
      await closeDatabase();
      await initializeDatabase();
      await runMigrations();

      const database = getDatabase();

      await database.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      await database.exec('VACUUM;');
      if (includeAnalyze) {
        await database.exec('ANALYZE;');
      }

      const sizeAfterBytes = getDbFileSizeBytes();

      await this.markOptimizationLogCompleted({
        id: logId,
        success: true,
        errorMessage: null,
        sizeAfterBytes,
        details: JSON.stringify({ includeAnalyze })
      });

      return {
        optimizationLogId: logId,
        operation,
        sizeBeforeBytes,
        sizeAfterBytes
      };
    } catch (error) {
      const sizeAfterBytes = getDbFileSizeBytes();

      await this.markOptimizationLogCompleted({
        id: logId,
        success: false,
        errorMessage: error?.message || 'Optimization failed',
        sizeAfterBytes,
        details: error?.stack ? JSON.stringify({ stack: error.stack }) : null
      });

      throw error;
    } finally {
      unlockMaintenance();
    }
  }
}
