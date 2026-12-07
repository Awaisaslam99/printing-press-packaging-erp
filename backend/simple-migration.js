import sqlite3 from 'sqlite3';
import path from 'path';
const { Database } = sqlite3;

const dbPath = path.join(process.cwd(), 'data', 'accounting.db');
const db = new Database(dbPath);

console.log('Running simple customer migration...');

db.serialize(() => {
    // Add address column if it doesn't exist
    db.run(`ALTER TABLE customers ADD COLUMN address TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
            console.error('Error adding address column:', err);
            process.exit(1);
        } else {
            console.log('Address column added or already exists');
            
            // Update address field from billing_address for existing records
            db.run(`UPDATE customers SET address = billing_address WHERE billing_address IS NOT NULL AND address IS NULL`, (err) => {
                if (err) {
                    console.error('Error updating address field:', err);
                    process.exit(1);
                } else {
                    console.log('Address field updated from billing_address');
                    console.log('Migration completed successfully!');
                    db.close();
                    process.exit(0);
                }
            });
        }
    });
});
