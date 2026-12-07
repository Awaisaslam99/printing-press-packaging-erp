import fs from 'fs';
import { config } from '../config/environment.js';
import { getDatabase } from '../config/database.js';

function safeIdent(name) {
  return String(name).replace(/"/g, '""');
}

function getFileSizeBytes(filePath) {
  try {
    if (!filePath) return 0;
    if (!fs.existsSync(filePath)) return 0;
    return fs.statSync(filePath).size || 0;
  } catch {
    return 0;
  }
}

export default class DbHealthService {
  async getHealth() {
    const database = getDatabase();
    const dbPath = config.database.path;

    const mainSize = getFileSizeBytes(dbPath);
    const walSize = getFileSizeBytes(`${dbPath}-wal`);
    const shmSize = getFileSizeBytes(`${dbPath}-shm`);

    const tables = await database
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all();

    const tableStats = [];
    for (const t of tables) {
      const name = t?.name;
      if (!name) continue;

      const row = await database.prepare(`SELECT COUNT(*) as count FROM "${safeIdent(name)}"`).get();
      const rowCount = Number(row?.count || 0);

      tableStats.push({
        name,
        rowCount,
        isEmpty: rowCount === 0
      });
    }

    return {
      sizes: {
        databaseBytes: mainSize,
        walBytes: walSize,
        shmBytes: shmSize,
        totalBytes: mainSize + walSize + shmSize
      },
      tables: tableStats,
      emptyTables: tableStats.filter((t) => t.isEmpty).map((t) => t.name)
    };
  }
}
