const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'data', 'accounting.db'));
db.all('SELECT id, status, payment_status FROM invoices', (err, rows) => {
  console.log(rows);
  db.close();
});
