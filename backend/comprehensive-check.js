import { initializeDatabase, getDatabase } from './src/config/database.js';

// Initialize the database first
await initializeDatabase();
const db = getDatabase();

console.log('=== COMPREHENSIVE DATABASE CHECK ===');

// Check if invoices table exists and has data
try {
  const tableInfo = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='invoices'").get();
  console.log('Invoices table exists:', !!tableInfo);
  
  if (tableInfo) {
    // Get total count
    const countResult = db.prepare("SELECT COUNT(*) as count FROM invoices").get();
    console.log('Total invoices in database:', countResult.count);
    
    // Get all invoices
    const allInvoices = db.prepare(`
      SELECT id, invoice_number, created_at, invoice_date, customer_id
      FROM invoices 
      ORDER BY created_at DESC
      LIMIT 10
    `).all();
    
    console.log('\nRecent invoices:');
    if (allInvoices && allInvoices.length > 0) {
      allInvoices.forEach(inv => {
        console.log(`  ID: ${inv.id}, Number: ${inv.invoice_number}, Date: ${inv.invoice_date}, Customer: ${inv.customer_id}, Created: ${inv.created_at}`);
      });
      
      // Check for today's invoices specifically
      const today = new Date();
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const date = today.getDate().toString().padStart(2, '0');
      
      const todayInvoices = allInvoices.filter(inv => 
        inv.invoice_number && inv.invoice_number.includes(`INV-${month}-${date}-`)
      );
      
      console.log(`\nToday's invoices (${month}-${date}): ${todayInvoices.length}`);
      todayInvoices.forEach(inv => {
        console.log(`  ID: ${inv.id}, Number: ${inv.invoice_number}`);
      });
      
      // Find the highest number for today
      let highestNumber = 0;
      todayInvoices.forEach(inv => {
        const parts = inv.invoice_number.split('-');
        if (parts.length === 4) {
          const num = parseInt(parts[3]);
          if (!isNaN(num) && num > highestNumber) {
            highestNumber = num;
          }
        }
      });
      
      console.log(`\nHighest invoice number for today: ${highestNumber}`);
      console.log(`Next invoice number should be: INV-${month}-${date}-${(highestNumber + 1).toString().padStart(2, '0')}`);
      
      // Check for any timestamp-based invoices
      const timestampInvoices = allInvoices.filter(inv => 
        inv.invoice_number && inv.invoice_number.match(/INV-\d{13}/)
      );
      
      console.log(`\nTimestamp-based invoices: ${timestampInvoices.length}`);
      timestampInvoices.forEach(inv => {
        console.log(`  ID: ${inv.id}, Number: ${inv.invoice_number}`);
      });
      
    } else {
      console.log('  No invoices found in database');
    }
  }
} catch (error) {
  console.error('Error checking database:', error);
}

console.log('\n=== END CHECK ===');
