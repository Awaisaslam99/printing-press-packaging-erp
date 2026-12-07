import { initializeDatabase, getDatabase } from './src/config/database.js';
import logger from './src/config/logger.js';

// Initialize the database first
await initializeDatabase();
const db = getDatabase();

console.log('Checking existing invoice numbers...');

// First, let's see all invoices
const allInvoices = db.prepare(`
  SELECT id, invoice_number, created_at 
  FROM invoices 
  ORDER BY created_at DESC
  LIMIT 10
`).all();

console.log('Recent invoices:');
if (allInvoices && allInvoices.length > 0) {
  allInvoices.forEach(inv => {
    console.log(`  ID: ${inv.id}, Number: ${inv.invoice_number}, Created: ${inv.created_at}`);
  });
} else {
  console.log('  No invoices found');
}

// Get all invoices with timestamp format (more precise query)
const timestampInvoices = db.prepare(`
  SELECT id, invoice_number, created_at 
  FROM invoices 
  WHERE invoice_number LIKE 'INV-%' 
    AND (LENGTH(invoice_number) = 17 OR LENGTH(invoice_number) > 13)
    AND invoice_number NOT LIKE 'INV-%-%-%'
  ORDER BY created_at
`).all();

console.log(`Found ${timestampInvoices ? timestampInvoices.length : 0} invoices with timestamp format:`);
if (timestampInvoices && timestampInvoices.length > 0) {
  timestampInvoices.forEach(inv => {
    console.log(`  ID: ${inv.id}, Number: ${inv.invoice_number}, Created: ${inv.created_at}`);
  });
}

// Get all invoices for today with the correct format
const today = new Date();
const month = (today.getMonth() + 1).toString().padStart(2, '0');
const date = today.getDate().toString().padStart(2, '0');

const todayInvoices = db.prepare(`
  SELECT id, invoice_number, created_at 
  FROM invoices 
  WHERE invoice_number LIKE 'INV-${month}-${date}-%'
  ORDER BY invoice_number
`).all();

console.log(`\nFound ${todayInvoices ? todayInvoices.length : 0} invoices for today (${month}-${date}) with correct format:`);
if (todayInvoices && todayInvoices.length > 0) {
  todayInvoices.forEach(inv => {
    console.log(`  ID: ${inv.id}, Number: ${inv.invoice_number}, Created: ${inv.created_at}`);
  });
}

// Find the highest number for today
let highestNumber = 0;
if (todayInvoices && todayInvoices.length > 0) {
  const lastInvoice = todayInvoices[todayInvoices.length - 1];
  const lastNumber = parseInt(lastInvoice.invoice_number.split('-').pop());
  if (!isNaN(lastNumber)) {
    highestNumber = lastNumber;
  }
}

console.log(`\nHighest invoice number for today: ${highestNumber}`);
console.log(`Next invoice number should be: INV-${month}-${date}-${(highestNumber + 1).toString().padStart(2, '0')}`);

// Clean up timestamp invoices by renumbering them
console.log('\nRenumbering timestamp invoices...');
let renumberedCount = 0;

if (timestampInvoices && timestampInvoices.length > 0) {
  timestampInvoices.forEach((invoice, index) => {
    const newNumber = `INV-${month}-${date}-${(highestNumber + index + 1).toString().padStart(2, '0')}`;
    
    try {
      db.prepare('UPDATE invoices SET invoice_number = ? WHERE id = ?').run(newNumber, invoice.id);
      console.log(`  Renumbered: ${invoice.invoice_number} -> ${newNumber}`);
      renumberedCount++;
    } catch (error) {
      console.error(`  Failed to renumber ${invoice.invoice_number}:`, error.message);
    }
  });
}

console.log(`\nSuccessfully renumbered ${renumberedCount} invoices.`);
console.log('Invoice number fix completed!');
