import { getDatabase, initializeDatabase } from '../src/config/database.js';

async function debugUsers() {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    const db = getDatabase();
    
    console.log('Querying users table...');
    const stmt = db.prepare('SELECT email, status, role FROM users');
    const users = await stmt.all();
    
    console.log('Users in database:');
    console.log(JSON.stringify(users, null, 2));
    
    if (users.length === 0) {
      console.log('No users found! Checking if table exists...');
      const tableStmt = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'");
      const tableExists = await tableStmt.get();
      console.log('Users table exists:', !!tableExists);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Debug failed:', error);
    process.exit(1);
  }
}

debugUsers();
