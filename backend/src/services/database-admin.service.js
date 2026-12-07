import { getDatabase } from '../config/database.js';
import { UserRepository } from '../repositories/user.repository.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { AuthorizationError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

const RESET_CONFIRMATION_TEXT = 'RESET DATABASE';
const DEFAULT_ADMIN_EMAIL = 'admin@printingpress.com';
const DEFAULT_ADMIN_PASSWORD = 'Admin@123';

export class DatabaseAdminService {
  constructor() {
    this.db = getDatabase();
    this.userRepository = new UserRepository();
  }

  async verifyAdminPassword({ user, password }) {
    if (!user || user.role !== 'admin') {
      throw new AuthorizationError('Insufficient permissions');
    }

    if (!password) {
      throw new ValidationError('Password is required');
    }

    const adminUser = await this.userRepository.findById(user.userId);
    if (!adminUser) {
      throw new AuthorizationError('Admin user not found');
    }

    const passwordOk = await comparePassword(password, adminUser.password_hash);
    if (!passwordOk) {
      throw new AuthorizationError('Password verification failed');
    }

    return true;
  }

  async getResetLogs({ limit = 20, offset = 0 } = {}) {
    const stmt = this.db.prepare(
      `SELECT * FROM db_reset_logs ORDER BY started_at DESC LIMIT ? OFFSET ?`
    );
    return await stmt.all(limit, offset);
  }

  async resetDatabase({
    mode,
    confirmationText,
    password,
    passwordVerified,
    user,
    ipAddress,
    userAgent
  }) {
    if (!user || user.role !== 'admin') {
      throw new AuthorizationError('Insufficient permissions');
    }

    if (confirmationText !== RESET_CONFIRMATION_TEXT) {
      throw new ValidationError(`Confirmation text must be exactly: ${RESET_CONFIRMATION_TEXT}`);
    }

    if (!password) {
      throw new ValidationError('Password is required');
    }

    if (mode !== 'full' && mode !== 'factory') {
      throw new ValidationError('Invalid reset mode');
    }

    const dbResetLogId = await this._createResetLog({
      mode,
      initiatedByUserId: user.userId,
      initiatedByUserEmail: user.email,
      ipAddress,
      userAgent
    });

    try {
      if (!passwordVerified) {
        await this.verifyAdminPassword({ user, password });
      }

      const { clearedTables, preservedTables } = await this._performReset({ mode });

      await this._markResetLogCompleted({
        id: dbResetLogId,
        success: true,
        details: JSON.stringify({ mode, clearedTables, preservedTables })
      });

      logger.warn(`Database reset completed. mode=${mode} initiated_by=${user.userId}`);

      return {
        success: true,
        mode,
        clearedTables,
        preservedTables
      };
    } catch (error) {
      logger.error('Database reset failed:', error);
      await this._markResetLogCompleted({
        id: dbResetLogId,
        success: false,
        errorMessage: error.message
      });
      throw error;
    }
  }

  async _createResetLog({
    mode,
    initiatedByUserId,
    initiatedByUserEmail,
    ipAddress,
    userAgent
  }) {
    const stmt = this.db.prepare(
      `INSERT INTO db_reset_logs (
        mode,
        initiated_by_user_id,
        initiated_by_user_email,
        ip_address,
        user_agent
      ) VALUES (?, ?, ?, ?, ?)`
    );

    const result = await stmt.run(
      mode,
      initiatedByUserId ?? null,
      initiatedByUserEmail ?? null,
      ipAddress ?? null,
      userAgent ?? null
    );

    return result.lastInsertRowid;
  }

  async _markResetLogCompleted({ id, success, errorMessage, details }) {
    const stmt = this.db.prepare(
      `UPDATE db_reset_logs
       SET completed_at = CURRENT_TIMESTAMP,
           success = ?,
           error_message = ?,
           details = ?
       WHERE id = ?`
    );

    await stmt.run(success ? 1 : 0, errorMessage ?? null, details ?? null, id);
  }

  async _performReset({ mode }) {
    const tables = await this._getUserTables();

    const alwaysPreserve = new Set([
      'migrations',
      'db_reset_logs',
      'db_backups',
      'db_backup_settings',
      'db_restore_logs',
      'db_optimization_logs',
      'users'
    ]);

    const factoryPreserve = new Set([
      ...alwaysPreserve,
      'company_settings',
      'expense_categories'
    ]);

    const preservedTables = mode === 'factory' ? factoryPreserve : alwaysPreserve;

    const clearedTables = tables.filter((t) => !preservedTables.has(t));

    await this.db.exec('PRAGMA foreign_keys = OFF;');

    try {
      await this.db.exec('BEGIN IMMEDIATE;');

      for (const table of clearedTables) {
        await this.db.prepare(`DELETE FROM ${table}`).run();
      }

      if (mode === 'factory' || mode === 'full') {
        await this.db.prepare(`DELETE FROM users WHERE email <> ?`).run(DEFAULT_ADMIN_EMAIL);

        const passwordHash = await hashPassword(DEFAULT_ADMIN_PASSWORD);

        await this.db
          .prepare(
            `INSERT OR IGNORE INTO users (email, password_hash, first_name, last_name, phone, role, status)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            DEFAULT_ADMIN_EMAIL,
            passwordHash,
            'Admin',
            'User',
            '+1-555-0001',
            'admin',
            'active'
          );

        await this.db
          .prepare(
            `UPDATE users
             SET password_hash = ?,
                 first_name = ?,
                 last_name = ?,
                 phone = ?,
                 role = ?,
                 status = ?,
                 deleted_at = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE email = ?`
          )
          .run(
            passwordHash,
            'Admin',
            'User',
            '+1-555-0001',
            'admin',
            'active',
            DEFAULT_ADMIN_EMAIL
          );
      }

      // Reset AUTOINCREMENT sequences (so next insert starts from 1)
      for (const table of clearedTables) {
        await this.db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(table);
      }

      // Ensure required baseline rows exist after a reset
      // Some parts of the app expect these tables to contain at least one row.
      await this.db
        .prepare(
          `INSERT OR IGNORE INTO company_settings (id, company_name)
           VALUES (1, 'ZAIN KHUSHNOOD PRINTERS')`
        )
        .run();

      await this.db
        .prepare(
          `INSERT OR IGNORE INTO expense_categories (name, color)
           VALUES
             ('Utility Bill', '#3b82f6'),
             ('Supplies', '#10b981'),
             ('Maintenance', '#f59e0b'),
             ('Travel', '#8b5cf6'),
             ('Rent', '#ef4444'),
             ('Salaries', '#06b6d4'),
             ('Marketing', '#ec4899'),
             ('Others', '#64748b')`
        )
        .run();

      await this.db.exec('COMMIT;');
    } catch (error) {
      try {
        await this.db.exec('ROLLBACK;');
      } catch (_) {
        // ignore rollback errors
      }
      throw error;
    } finally {
      await this.db.exec('PRAGMA foreign_keys = ON;');
    }

    return {
      clearedTables,
      preservedTables: Array.from(preservedTables)
    };
  }

  async _getUserTables() {
    const rows = await this.db
      .prepare(
        `SELECT name
         FROM sqlite_master
         WHERE type = 'table'
           AND name NOT LIKE 'sqlite_%'
         ORDER BY name ASC`
      )
      .all();

    return rows.map((r) => r.name);
  }
}

export default DatabaseAdminService;
