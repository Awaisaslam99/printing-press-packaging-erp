// Simple database check
const Database = require('better-sqlite3');
const path = require('path');

try {
  const dbPath = path.join(__dirname, 'database.sqlite');
  const db = new Database(dbPath);
  
  console.log('=== DATABASE ANALYSIS ===');
  
  // Check if customers table exists and has data
  console.log('\n1. CUSTOMERS:');
  const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  console.log(`Total customers: ${customerCount.count}`);
  
  if (customerCount.count > 0) {
    const customers = db.prepare('SELECT id, name, customer_type FROM customers LIMIT 3').all();
    console.log('Sample customers:', customers);
  }
  
  // Check invoices table
  console.log('\n2. INVOICES:');
  const invoiceCount = db.prepare('SELECT COUNT(*) as count FROM invoices WHERE deleted_at IS NULL').get();
  console.log(`Total invoices: ${invoiceCount.count}`);
  
  if (invoiceCount.count > 0) {
    const invoices = db.prepare('SELECT id, invoice_number, customer_id, customer_name FROM invoices WHERE deleted_at IS NULL LIMIT 3').all();
    console.log('Sample invoices:', invoices);
  }
  
  // Check payments table
  console.log('\n3. PAYMENTS:');
  const paymentCount = db.prepare('SELECT COUNT(*) as count FROM payments WHERE deleted_at IS NULL').get();
  console.log(`Total payments: ${paymentCount.count}`);
  
  if (paymentCount.count > 0) {
    const payments = db.prepare('SELECT id, payment_number, customer_id, customer_name FROM payments WHERE deleted_at IS NULL LIMIT 3').all();
    console.log('Sample payments:', payments);
  }
  
  // Test specific customer queries
  console.log('\n4. TEST CUSTOMER 1:');
  const customer1 = db.prepare('SELECT * FROM customers WHERE id = 1').get();
  console.log('Customer 1:', customer1);
  
  if (customer1) {
    const cust1Invoices = db.prepare('SELECT * FROM invoices WHERE customer_id = 1 AND deleted_at IS NULL').all();
    console.log('Customer 1 invoices by ID:', cust1Invoices);
    
    if (cust1Invoices.length === 0 && customer1.name) {
      const cust1InvoicesByName = db.prepare('SELECT * FROM invoices WHERE customer_name = ? AND deleted_at IS NULL').all(customer1.name);
      console.log(`Customer 1 invoices by name "${customer1.name}":`, cust1InvoicesByName);
    }
    
    const cust1Payments = db.prepare('SELECT * FROM payments WHERE customer_id = 1 AND deleted_at IS NULL').all();
    console.log('Customer 1 payments by ID:', cust1Payments);
    
    if (cust1Payments.length === 0 && customer1.name) {
      const cust1PaymentsByName = db.prepare('SELECT * FROM payments WHERE customer_name = ? AND deleted_at IS NULL').all(customer1.name);
      console.log(`Customer 1 payments by name "${customer1.name}":`, cust1PaymentsByName);
    }
  }
  
  db.close();
  console.log('\n=== ANALYSIS COMPLETE ===');
} catch (error) {
  console.error('Database error:', error.message);
}
