const sqlite3 = require('sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'accounting.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    return;
  }
  
  // Get user details
  db.all('SELECT id, email, password_hash, role FROM users WHERE deleted_at IS NULL', (err, users) => {
    if (err) {
      console.error('Error fetching users:', err);
      return;
    }
    
    console.log('User details:', users);
    db.close();
  });
});
