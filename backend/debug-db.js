import fs from 'fs';
import path from 'path';

const dbPath = './data/accounting.db';

console.log('Database path:', path.resolve(dbPath));
console.log('Database exists:', fs.existsSync(dbPath));

if (fs.existsSync(dbPath)) {
  const stats = fs.statSync(dbPath);
  console.log('Database size:', stats.size, 'bytes');
  console.log('Last modified:', stats.mtime);
} else {
  console.log('Database file does not exist!');
}
