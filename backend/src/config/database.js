import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './environment.js';
import logger from './logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db = null;

export function initializeDatabase() {
  return new Promise((resolve, reject) => {
    const maxRetries = 3;
    let retryCount = 0;

    function attemptConnection() {
      try {
        const dbDir = path.dirname(config.database.path);
        
        if (!fs.existsSync(dbDir)) {
          fs.mkdirSync(dbDir, { recursive: true });
        }

        db = new sqlite3.Database(config.database.path, (err) => {
          if (err) {
            logger.error(`Database initialization failed (attempt ${retryCount + 1}):`, err);
            retryCount++;
            
            if (retryCount < maxRetries) {
              logger.info(`Retrying database connection in 2 seconds... (${retryCount}/${maxRetries})`);
              setTimeout(attemptConnection, 2000);
            } else {
              logger.error('Max retries reached. Database initialization failed.');
              reject(err);
            }
          } else {
            // Configure database with error handling
            db.run('PRAGMA journal_mode = WAL', (err) => {
              if (err) logger.warn('WAL mode setup failed:', err);
            });
            
            db.run('PRAGMA foreign_keys = ON', (err) => {
              if (err) logger.warn('Foreign keys setup failed:', err);
            });
            
            db.run('PRAGMA synchronous = NORMAL', (err) => {
              if (err) logger.warn('Synchronous mode setup failed:', err);
            });

            // Handle database errors
            db.on('error', (err) => {
              logger.error('Database error:', err);
              // Don't crash the server on database errors
            });

            logger.info(`Database initialized at ${config.database.path}`);
            resolve(db);
          }
        });
      } catch (error) {
        logger.error(`Database initialization exception (attempt ${retryCount + 1}):`, error);
        retryCount++;
        
        if (retryCount < maxRetries) {
          logger.info(`Retrying database connection in 2 seconds... (${retryCount}/${maxRetries})`);
          setTimeout(attemptConnection, 2000);
        } else {
          logger.error('Max retries reached. Database initialization failed.');
          reject(error);
        }
      }
    }

    attemptConnection();
  });
}

// Wrapper to provide promise-based helpers for sqlite3.
// IMPORTANT: This wrapper is dynamic: it always uses the *current* module-level `db`.
// That way, long-lived services/repositories keep working after closeDatabase()/initializeDatabase().
class DatabaseWrapper {
  constructor(getDb) {
    this.getDb = getDb;
  }

  _withDb(fn) {
    try {
      const activeDb = this.getDb();
      if (!activeDb) {
        return Promise.reject(new Error('Database not initialized. Please try again.'));
      }
      return fn(activeDb);
    } catch (error) {
      return Promise.reject(error);
    }
  }

  prepare(sql) {
    return {
      get: (...params) => {
        return this._withDb(
          (activeDb) =>
            new Promise((resolve, reject) => {
              activeDb.get(sql, params, function (err, row) {
                if (err) reject(err);
                else resolve(row);
              });
            })
        );
      },
      all: (...params) => {
        return this._withDb(
          (activeDb) =>
            new Promise((resolve, reject) => {
              activeDb.all(sql, params, function (err, rows) {
                if (err) reject(err);
                else resolve(rows || []);
              });
            })
        );
      },
      run: (...params) => {
        return this._withDb(
          (activeDb) =>
            new Promise((resolve, reject) => {
              activeDb.run(sql, params, function (err) {
                if (err) reject(err);
                else resolve({ lastInsertRowid: this.lastID, changes: this.changes });
              });
            })
        );
      }
    };
  }

  run(sql, params, callback) {
    const activeDb = this.getDb();
    if (!activeDb) {
      const err = new Error('Database not initialized. Please try again.');
      if (typeof callback === 'function') return callback(err);
      throw err;
    }
    return activeDb.run(sql, params, callback);
  }

  exec(sql) {
    return this._withDb(
      (activeDb) =>
        new Promise((resolve, reject) => {
          activeDb.exec(sql, (err) => {
            if (err) reject(err);
            else resolve();
          });
        })
    );
  }

  close(callback) {
    const activeDb = this.getDb();
    if (!activeDb) {
      if (typeof callback === 'function') return callback();
      return;
    }
    return activeDb.close(callback);
  }
}

export function getDatabase() {
  return new DatabaseWrapper(() => db);
}

export function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) {
          logger.error('Error closing database:', err);
          reject(err);
        } else {
          db = null;
          logger.info('Database connection closed');
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
}

export function runMigrations() {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    const migrationsDir = path.join(__dirname, '../migrations');

    if (!fs.existsSync(migrationsDir)) {
      logger.warn('Migrations directory not found');
      resolve();
      return;
    }

    // Create migrations table if it doesn't exist
    database.exec(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)
      .then(() => {
        // Get all migration files
        const migrationFiles = fs.readdirSync(migrationsDir)
          .filter(f => f.endsWith('.sql'))
          .sort();

        // Get already executed migrations
        return database.prepare('SELECT filename FROM migrations').all();
      })
      .then(executedMigrations => {
        const migrationFiles = fs.readdirSync(migrationsDir)
          .filter(f => f.endsWith('.sql'))
          .sort();
        
        const executedFilenames = executedMigrations.map(m => m.filename);
        const pendingMigrations = migrationFiles.filter(file => !executedFilenames.includes(file));

        if (pendingMigrations.length === 0) {
          logger.info('No pending migrations');
          resolve();
          return;
        }

        let completed = 0;

        pendingMigrations.forEach(file => {
          try {
            const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
            
            // Execute migration
            database.exec(sql)
              .then(() => {
                // Record migration as executed
                return database.prepare('INSERT INTO migrations (filename) VALUES (?)').run(file);
              })
              .then(() => {
                logger.info(`Migration executed: ${file}`);
                completed++;
                if (completed === pendingMigrations.length) {
                  resolve();
                }
              })
              .catch(err => {
                logger.error(`Migration failed: ${file}`, err);
                reject(err);
              });
          } catch (error) {
            logger.error(`Migration failed: ${file}`, error);
            reject(error);
          }
        });
      })
      .catch(err => {
        logger.error('Failed to create migrations table or get executed migrations:', err);
        reject(err);
      });
  });
}

export function backupDatabase() {
  return new Promise((resolve, reject) => {
    try {
      const backupDir = config.database.backupPath;
      
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = path.join(backupDir, `accounting_${timestamp}.db`);

      if (!db) {
        throw new Error('Database not initialized. Call initializeDatabase() first.');
      }

      // Prefer VACUUM INTO (atomic consistent snapshot). If unavailable, checkpoint WAL and copy.
      db.run('VACUUM INTO ?', [backupPath], (vacuumErr) => {
        if (!vacuumErr) {
          logger.info(`Database backed up to ${backupPath}`);
          return resolve(backupPath);
        }

        logger.warn('VACUUM INTO backup failed, falling back to WAL checkpoint + file copy:', vacuumErr);

        db.run('PRAGMA wal_checkpoint(TRUNCATE);', [], (checkpointErr) => {
          if (checkpointErr) {
            logger.warn('WAL checkpoint failed during backup fallback:', checkpointErr);
          }

          try {
            fs.copyFileSync(config.database.path, backupPath);
            logger.info(`Database backed up to ${backupPath}`);
            resolve(backupPath);
          } catch (copyErr) {
            logger.error('Database backup failed:', copyErr);
            reject(copyErr);
          }
        });
      });
    } catch (error) {
      logger.error('Database backup failed:', error);
      reject(error);
    }
  });
}

export function backupDatabaseTo(destinationPath) {
  return new Promise((resolve, reject) => {
    try {
      if (!destinationPath) {
        throw new Error('Destination path is required');
      }

      const backupDir = path.dirname(destinationPath);
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      if (!db) {
        throw new Error('Database not initialized. Call initializeDatabase() first.');
      }

      db.run('VACUUM INTO ?', [destinationPath], (vacuumErr) => {
        if (!vacuumErr) {
          logger.info(`Database backed up to ${destinationPath}`);
          return resolve(destinationPath);
        }

        logger.warn('VACUUM INTO backup failed, falling back to WAL checkpoint + file copy:', vacuumErr);
        db.run('PRAGMA wal_checkpoint(TRUNCATE);', [], (checkpointErr) => {
          if (checkpointErr) {
            logger.warn('WAL checkpoint failed during backup fallback:', checkpointErr);
          }

          try {
            fs.copyFileSync(config.database.path, destinationPath);
            logger.info(`Database backed up to ${destinationPath}`);
            resolve(destinationPath);
          } catch (copyErr) {
            logger.error('Database backup failed:', copyErr);
            reject(copyErr);
          }
        });
      });
    } catch (error) {
      reject(error);
    }
  });
}

export default getDatabase;
