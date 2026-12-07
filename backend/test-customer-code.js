import sqlite3 from 'sqlite3';
import path from 'path';
const { Database } = sqlite3;

const dbPath = path.join(process.cwd(), 'data', 'accounting.db');
const db = new Database(dbPath);

console.log('Testing customer code generation...');

// Check existing customer codes
db.all("SELECT customer_code FROM customers WHERE deleted_at IS NULL ORDER BY customer_code", (err, rows) => {
    if (err) {
        console.error('Error:', err);
    } else {
        console.log('Existing customer codes:');
        rows.forEach(row => {
            console.log(`- ${row.customer_code}`);
        });
        
        // Test the getNextCustomerCode logic
        const query = `
          SELECT customer_code 
          FROM customers 
          WHERE deleted_at IS NULL 
          AND customer_code LIKE 'CUST%' 
          ORDER BY CAST(SUBSTR(customer_code, 5) AS INTEGER) DESC 
          LIMIT 1
        `;
        
        db.get(query, (err, lastCustomer) => {
            if (err) {
                console.error('Error getting last customer:', err);
            } else {
                console.log('\nLast customer:', lastCustomer);
                
                let nextCode;
                if (lastCustomer) {
                    const lastNumber = parseInt(lastCustomer.customer_code.replace('CUST', ''));
                    const nextNumber = lastNumber + 1;
                    nextCode = `CUST${nextNumber.toString().padStart(3, '0')}`;
                } else {
                    nextCode = 'CUST001';
                }
                
                console.log('Next customer code should be:', nextCode);
            }
            db.close();
        });
    }
});
