import sqlite3 from 'sqlite3';
import path from 'path';
const { Database } = sqlite3;

const dbPath = path.join(process.cwd(), 'data', 'accounting.db');
const db = new Database(dbPath);

console.log('Checking ALL customers in database...');

// Check ALL customers including deleted ones
db.all("SELECT id, customer_code, name, deleted_at FROM customers ORDER BY id", (err, rows) => {
    if (err) {
        console.error('Error:', err);
    } else {
        console.log('ALL customers in database:');
        if (rows.length === 0) {
            console.log('No customers found');
        } else {
            rows.forEach(row => {
                console.log(`ID: ${row.id}, Code: ${row.customer_code}, Name: ${row.name}, Deleted: ${row.deleted_at || 'No'}`);
            });
        }
        
        // Check specifically for CUST001
        db.get("SELECT * FROM customers WHERE customer_code = 'CUST001'", (err, cust001) => {
            if (err) {
                console.error('Error checking CUST001:', err);
            } else {
                console.log('\nCUST001 record:', cust001 || 'Not found');
            }
            db.close();
        });
    }
});
