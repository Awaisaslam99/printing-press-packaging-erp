// Test the actual database content and structure
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

try {
  const dbPath = path.join(__dirname, 'database.sqlite');
  console.log('Database path:', dbPath);
  
  const db = new Database(dbPath);
  
  console.log('\n=== COMPREHENSIVE DATABASE ANALYSIS ===');
  
  // Check all tables
  console.log('\n1. ALL TABLES:');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables:', tables.map(t => t.name));
  
  // Check customers table structure
  console.log('\n2. CUSTOMERS TABLE STRUCTURE:');
  const customerSchema = db.prepare("PRAGMA table_info(customers)").all();
  console.log('Customer columns:', customerSchema.map(col => `${col.name} (${col.type})`));
  
  // Check customers data
  console.log('\n3. CUSTOMERS DATA:');
  const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  console.log(`Total customers: ${customerCount?.count || 0}`);
  
  if (customerCount?.count > 0) {
    const customers = db.prepare('SELECT id, name, customer_type, customer_code FROM customers LIMIT 3').all();
    console.log('Sample customers:', customers);
  }
  
  // Check invoices table structure
  console.log('\n4. INVOICES TABLE STRUCTURE:');
  try {
    const invoiceSchema = db.prepare("PRAGMA table_info(invoices)").all();
    console.log('Invoice columns:', invoiceSchema.map(col => `${col.name} (${col.type})`));
  } catch (error) {
    console.log('Error getting invoice schema:', error.message);
  }
  
  // Check invoices data
  console.log('\n5. INVOICES DATA:');
  try {
    const invoiceCount = db.prepare('SELECT COUNT(*) as count FROM invoices WHERE deleted_at IS NULL').get();
    console.log(`Total invoices: ${invoiceCount?.count || 0}`);
    
    if (invoiceCount?.count > 0) {
      const invoices = db.prepare('SELECT id, invoice_number, customer_id, customer_name, customer_type FROM invoices WHERE deleted_at IS NULL LIMIT 3').all();
      console.log('Sample invoices:', invoices);
    }
  } catch (error) {
    console.log('Error getting invoices:', error.message);
  }
  
  // Check payments table structure
  console.log('\n6. PAYMENTS TABLE STRUCTURE:');
  try {
    const paymentSchema = db.prepare("PRAGMA table_info(payments)").all();
    console.log('Payment columns:', paymentSchema.map(col => `${col.name} (${col.type})`));
  } catch (error) {
    console.log('Error getting payment schema:', error.message);
  }
  
  // Check payments data
  console.log('\n7. PAYMENTS DATA:');
  try {
    const paymentCount = db.prepare('SELECT COUNT(*) as count FROM payments WHERE deleted_at IS NULL').get();
    console.log(`Total payments: ${paymentCount?.count || 0}`);
    
    if (paymentCount?.count > 0) {
      const payments = db.prepare('SELECT id, payment_number, customer_id, customer_name FROM payments WHERE deleted_at IS NULL LIMIT 3').all();
      console.log('Sample payments:', payments);
    }
  } catch (error) {
    console.log('Error getting payments:', error.message);
  }
  
  // Test specific customer queries
  console.log('\n8. TEST CUSTOMER QUERIES:');
  try {
    const customer1 = db.prepare('SELECT * FROM customers WHERE id = 1').get();
    console.log('Customer 1:', customer1);
    
    if (customer1) {
      console.log('\nTesting invoices for customer 1:');
      const cust1Invoices = db.prepare('SELECT * FROM invoices WHERE customer_id = 1 AND deleted_at IS NULL').all();
      console.log('By customer_id:', cust1Invoices);
      
      if (cust1Invoices.length === 0 && customer1.name) {
        const cust1InvoicesByName = db.prepare('SELECT * FROM invoices WHERE customer_name = ? AND deleted_at IS NULL').all(customer1.name);
        console.log(`By customer_name "${customer1.name}":`, cust1InvoicesByName);
      }
      
      console.log('\nTesting payments for customer 1:');
      const cust1Payments = db.prepare('SELECT * FROM payments WHERE customer_id = 1 AND deleted_at IS NULL').all();
      console.log('By customer_id:', cust1Payments);
      
      if (cust1Payments.length === 0 && customer1.name) {
        const cust1PaymentsByName = db.prepare('SELECT * FROM payments WHERE customer_name = ? AND deleted_at IS NULL').all(customer1.name);
        console.log(`By customer_name "${customer1.name}":`, cust1PaymentsByName);
      }
    }
  } catch (error) {
    console.log('Error testing customer queries:', error.message);
  }
  
  db.close();
  console.log('\n=== ANALYSIS COMPLETE ===');
} catch (error) {
  console.error('Database connection error:', error.message);
  console.error('Stack:', error.stack);
}
