import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'data', 'accounting.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    return;
  }
  console.log('Database opened successfully');
  
  // Check if expenses table exists
  db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='expenses'", (err, row) => {
    if (err) {
      console.error('Error checking table:', err);
      return;
    }
    
    if (!row) {
      console.log('Expenses table does not exist');
      return;
    }
    
    console.log('Expenses table exists');
    
    // Count expenses
    db.get('SELECT COUNT(*) as count FROM expenses WHERE deleted_at IS NULL', (err, result) => {
      if (err) {
        console.error('Error counting expenses:', err);
        return;
      }
      
      console.log('Total expenses:', result.count);
      
      if (result.count > 0) {
        // Get sample expenses
        db.all('SELECT * FROM expenses WHERE deleted_at IS NULL LIMIT 5', (err, expenses) => {
          if (err) {
            console.error('Error fetching expenses:', err);
            return;
          }
          
          console.log('Sample expenses:', expenses);
          db.close();
        });
      } else {
        console.log('No expenses found in database');
        db.close();
      }
    });
  });
});
