import sqlite3 from 'sqlite3';
import path from 'path';
const { Database } = sqlite3;

const dbPath = path.join(process.cwd(), 'data', 'accounting.db');
const db = new Database(dbPath);

console.log('Resetting all customer records...');

// Delete ALL customer records (both active and deleted)
db.run("DELETE FROM customers", (err) => {
    if (err) {
        console.error('Error deleting customers:', err);
        process.exit(1);
    } else {
        console.log('All customer records deleted successfully');
        
        // Verify no customers remain
        db.get("SELECT COUNT(*) as count FROM customers", (err, result) => {
            if (err) {
                console.error('Error checking customer count:', err);
            } else {
                console.log(`Remaining customer count: ${result.count}`);
                console.log('Customer numbering will now start from CUST001');
            }
            db.close();
        });
    }
});
