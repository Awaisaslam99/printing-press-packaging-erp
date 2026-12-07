import sqlite3 from 'sqlite3';
import path from 'path';
const { Database } = sqlite3;

const dbPath = path.join(process.cwd(), 'data', 'accounting.db');
const db = new Database(dbPath);

db.serialize(() => {
    console.log('Current customers table schema:');
    db.all("PRAGMA table_info(customers)", (err, rows) => {
        if (err) {
            console.error('Error:', err);
        } else {
            rows.forEach(row => {
                console.log(`${row.name}: ${row.type} ${row.notnull ? 'NOT NULL' : ''} ${row.dflt_value ? `DEFAULT ${row.dflt_value}` : ''}`);
            });
        }
        db.close();
    });
});
