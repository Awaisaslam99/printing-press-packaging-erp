import { BaseRepository } from './base.repository.js';
import { getDatabase } from '../config/database.js';

export class UserRepository extends BaseRepository {
  constructor() {
    super('users');
  }

  async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = ? AND deleted_at IS NULL';
    const stmt = this.db.prepare(query);
    return await stmt.get(email);
  }

  findByRole(role, options = {}) {
    const { limit = 100, offset = 0 } = options;
    const query = `
      SELECT * FROM users 
      WHERE role = ? AND deleted_at IS NULL 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `;
    const stmt = this.db.prepare(query);
    return stmt.all(role, limit, offset);
  }

  updateLastLogin(userId) {
    const query = 'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?';
    const stmt = this.db.prepare(query);
    return stmt.run(userId);
  }

  getActiveUsers() {
    const query = `
      SELECT id, email, first_name, last_name, role, status, last_login, created_at 
      FROM users 
      WHERE status = 'active' AND deleted_at IS NULL 
      ORDER BY created_at DESC
    `;
    const stmt = this.db.prepare(query);
    return stmt.all();
  }
}

export default UserRepository;
