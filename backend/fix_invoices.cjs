const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'accounting.db');
const db = new sqlite3.Database(dbPath);

console.log('Fixing old invoices...');

db.run(`
  UPDATE invoices 
  SET amount_due = MAX(total_amount - amount_paid, 0),
      payment_status = CASE 
          WHEN amount_paid >= total_amount THEN 'paid'
          WHEN amount_paid > 0 THEN 'partially_paid'
          ELSE 'unpaid'
      END,
      status = CASE 
          WHEN status IN ('draft', 'sent', 'viewed') AND amount_paid >= total_amount THEN 'paid'
          ELSE status 
      END
  WHERE deleted_at IS NULL;
`, function(err) {
  if (err) {
    console.error('Error:', err);
  } else {
    console.log(`Updated invoices. Rows affected: ${this.changes}`);
  }
  db.close();
});
