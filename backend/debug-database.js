// Debug script to check database structure and data relationships
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

console.log('=== DATABASE DEBUG ===');

// Check customers table
console.log('\n1. CUSTOMERS TABLE:');
try {
  const customers = db.prepare('SELECT id, name, customer_type, customer_code FROM customers LIMIT 5').all();
  console.log('Sample customers:', customers);
} catch (error) {
  console.log('Error reading customers:', error.message);
}

// Check invoices table structure
console.log('\n2. INVOICES TABLE STRUCTURE:');
try {
  const invoiceSchema = db.prepare("PRAGMA table_info(invoices)").all();
  console.log('Invoice columns:', invoiceSchema.map(col => `${col.name} (${col.type})`));
} catch (error) {
  console.log('Error getting invoice schema:', error.message);
}

// Check payments table structure  
console.log('\n3. PAYMENTS TABLE STRUCTURE:');
try {
  const paymentSchema = db.prepare("PRAGMA table_info(payments)").all();
  console.log('Payment columns:', paymentSchema.map(col => `${col.name} (${col.type})`));
} catch (error) {
  console.log('Error getting payment schema:', error.message);
}

// Check sample invoices data
console.log('\n4. SAMPLE INVOICES:');
try {
  const invoices = db.prepare('SELECT id, invoice_number, customer_id, customer_name, customer_type FROM invoices LIMIT 5').all();
  console.log('Sample invoices:', invoices);
} catch (error) {
  console.log('Error reading invoices:', error.message);
}

// Check sample payments data
console.log('\n5. SAMPLE PAYMENTS:');
try {
  const payments = db.prepare('SELECT id, payment_number, customer_id, customer_name FROM payments LIMIT 5').all();
  console.log('Sample payments:', payments);
} catch (error) {
  console.log('Error reading payments:', error.message);
}

// Test specific customer (ID 1)
console.log('\n6. TEST CUSTOMER ID 1:');
try {
  const customer = db.prepare('SELECT * FROM customers WHERE id = 1').get();
  console.log('Customer 1:', customer);
  
  const customerInvoices = db.prepare('SELECT * FROM invoices WHERE customer_id = 1').all();
  console.log('Invoices for customer 1:', customerInvoices);
  
  const customerPayments = db.prepare('SELECT * FROM payments WHERE customer_id = 1').all();
  console.log('Payments for customer 1:', customerPayments);
} catch (error) {
  console.log('Error testing customer 1:', error.message);
}

// Check if invoices exist with customer_name instead
console.log('\n7. CHECK BY CUSTOMER NAME:');
try {
  const customer = db.prepare('SELECT name FROM customers WHERE id = 1').get();
  if (customer) {
    const invoicesByName = db.prepare('SELECT * FROM invoices WHERE customer_name = ?').all(customer.name);
    console.log(`Invoices for customer name "${customer.name}":`, invoicesByName);
    
    const paymentsByName = db.prepare('SELECT * FROM payments WHERE customer_name = ?').all(customer.name);
    console.log(`Payments for customer name "${customer.name}":`, paymentsByName);
  }
} catch (error) {
  console.log('Error checking by name:', error.message);
}

db.close();
