import { getDatabase } from '../config/database.js';
import { DatabaseError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class BaseRepository {
  constructor(tableName) {
    this.tableName = tableName;
    this.db = getDatabase();
  }

  async findAll(options = {}) {
    try {
      const { limit = 100, offset = 0, orderBy = 'id', orderDir = 'ASC' } = options;
      
      // Validate inputs to prevent SQL injection
      if (typeof limit !== 'number' || limit < 0 || limit > 10000) {
        throw new DatabaseError('Invalid limit parameter');
      }
      if (typeof offset !== 'number' || offset < 0 || offset > 1000000) {
        throw new DatabaseError('Invalid offset parameter');
      }
      
      let query = `SELECT * FROM ${this.tableName} WHERE deleted_at IS NULL`;
      let params = [];
      
      if (options.where) {
        const conditions = Object.entries(options.where)
          .map(([key, value]) => `${key} = ?`)
          .join(' AND ');
        query += ` AND ${conditions}`;
        params = Object.values(options.where);
      }
      
      // Handle date conditions separately
      if (options.dateConditions && options.dateParams) {
        query += ` AND ${options.dateConditions}`;
        params = [...params, ...options.dateParams];
      }

      query += ` ORDER BY ${orderBy} ${orderDir} LIMIT ? OFFSET ?`;

      const stmt = this.db.prepare(query);
      
      return stmt.all(...params, limit, offset);
    } catch (error) {
      logger.error(`Error finding all ${this.tableName}: ${error?.message || error}`);
      logger.error(`FindAll query for ${this.tableName}:`, {
        table: this.tableName,
        orderBy: options?.orderBy || 'id',
        orderDir: options?.orderDir || 'ASC',
        where: options?.where,
        limit: options?.limit,
        offset: options?.offset
      });
      
      // Return empty array instead of throwing to prevent server crashes
      logger.warn(`Returning empty result set for ${this.tableName} due to error`);
      return [];
    }
  }

  async findById(id) {
    try {
      const query = `SELECT * FROM ${this.tableName} WHERE id = ? AND deleted_at IS NULL`;
      const stmt = this.db.prepare(query);
      return stmt.get(id);
    } catch (error) {
      logger.error(`Error finding ${this.tableName} by id:`, error);
      throw new DatabaseError(`Failed to fetch ${this.tableName}`);
    }
  }

  findOne(where) {
    try {
      const conditions = Object.entries(where)
        .map(([key]) => `${key} = ?`)
        .join(' AND ');
      
      const query = `SELECT * FROM ${this.tableName} WHERE ${conditions} AND deleted_at IS NULL`;
      const stmt = this.db.prepare(query);
      
      return stmt.get(...Object.values(where));
    } catch (error) {
      logger.error(`Error finding one ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to fetch ${this.tableName}`);
    }
  }

  async create(data) {
    try {
      const columns = Object.keys(data);
      const placeholders = columns.map(() => '?').join(', ');
      const values = Object.values(data);

      const query = `INSERT INTO ${this.tableName} (${columns.join(', ')}) VALUES (${placeholders})`;
      const stmt = this.db.prepare(query);
      
      const result = await stmt.run(...values);
      return await this.findById(result.lastInsertRowid);
    } catch (error) {
      logger.error(`Error creating ${this.tableName}: ${error?.message || error}`);
      logger.error(`Create query for ${this.tableName}:`, {
        table: this.tableName,
        columns: Object.keys(data || {}),
        query: `INSERT INTO ${this.tableName} (${Object.keys(data || {}).join(', ')}) VALUES (${Object.keys(data || {}).map(() => '?').join(', ')})`
      });
      throw new DatabaseError(`Failed to create ${this.tableName}`);
    }
  }

  async update(id, data) {
    try {
      // No columns to set (e.g. every field the caller sent was stripped by
      // validation): skip the UPDATE rather than emit "SET , updated_at ="
      // and fail with a syntax error.
      if (!data || Object.keys(data).length === 0) {
        return await this.findById(id);
      }

      const updates = Object.keys(data)
        .map(key => `${key} = ?`)
        .join(', ');

      const values = [...Object.values(data), id];
      const query = `UPDATE ${this.tableName} SET ${updates}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

      const stmt = this.db.prepare(query);
      await stmt.run(...values);

      return await this.findById(id);
    } catch (error) {
      logger.error(`Error updating ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to update ${this.tableName}`);
    }
  }

  async delete(id) {
    try {
      // Soft delete: every table here is queried everywhere else through
      // "WHERE deleted_at IS NULL". A hard DELETE would silently break that
      // convention - the row vanishes from the audit trail and anything
      // still pointing at it (e.g. a payment's invoice_id) is left dangling.
      const stmt = this.db.prepare(`UPDATE ${this.tableName} SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?`);
      await stmt.run(id);
      return true;
    } catch (error) {
      logger.error(`Error deleting ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to delete ${this.tableName}`);
    }
  }

  async deleteAll() {
    try {
      const stmt = this.db.prepare(`DELETE FROM ${this.tableName}`);
      await stmt.run();
      return true;
    } catch (error) {
      logger.error(`Error deleting all from ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to delete all from ${this.tableName}`);
    }
  }

  count(where = {}) {
    try {
      let query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE deleted_at IS NULL`;
      
      if (Object.keys(where).length > 0) {
        const conditions = Object.entries(where)
          .map(([key]) => `${key} = ?`)
          .join(' AND ');
        query += ` AND ${conditions}`;
      }

      const stmt = this.db.prepare(query);
      const result = stmt.get(...Object.values(where));
      
      return result.count;
    } catch (error) {
      logger.error(`Error counting ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to count ${this.tableName}`);
    }
  }

  exists(where) {
    try {
      const conditions = Object.entries(where)
        .map(([key]) => `${key} = ?`)
        .join(' AND ');
      
      const query = `SELECT 1 FROM ${this.tableName} WHERE ${conditions} AND deleted_at IS NULL LIMIT 1`;
      const stmt = this.db.prepare(query);
      
      return stmt.get(...Object.values(where)) !== undefined;
    } catch (error) {
      logger.error(`Error checking existence in ${this.tableName}:`, error);
      throw new DatabaseError(`Failed to check ${this.tableName}`);
    }
  }
}

export default BaseRepository;
