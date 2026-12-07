import { initializeDatabase, getDatabase } from './src/config/database.js';

// Initialize the database first
await initializeDatabase();
const db = getDatabase();

console.log('Testing simple database queries...');

try {
  // Test basic query
  const result1 = db.prepare("SELECT 1 as test").get();
  console.log('Basic query result:', result1);
  
  // Test table existence
  const result2 = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('All tables:', result2);
  
  // Test count query differently
  const result3 = db.prepare("SELECT COUNT(*) as cnt FROM invoices").get();
  console.log('Count query result:', result3);
  
  // Test raw query
  const result4 = db.prepare("SELECT * FROM invoices LIMIT 5").all();
  console.log('Raw invoices query result:', result4);
  
} catch (error) {
  console.error('Query error:', error);
}
