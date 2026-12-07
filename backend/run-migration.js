import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';
const { Database } = sqlite3;

const dbPath = path.join(process.cwd(), 'data', 'accounting.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Read and run the migration
const migrationPath = path.join(process.cwd(), 'src', 'migrations', '002_update_customer_fields.sql');
const migration = fs.readFileSync(migrationPath, 'utf8');

console.log('Running customer fields migration...');

db.serialize(() => {
    db.exec(migration, (err) => {
        if (err) {
            console.error('Migration failed:', err);
            process.exit(1);
        } else {
            console.log('Migration completed successfully!');
            db.close();
            process.exit(0);
        }
    });
});
