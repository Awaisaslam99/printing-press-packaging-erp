import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { backupDatabase } from '../src/config/database.js';
import logger from '../src/config/logger.js';

async function backup() {
  try {
    logger.info('Starting database backup...');
    console.log('\n▶ Creating database backup...\n');

    const backupPath = await backupDatabase();

    logger.info(`Database backed up successfully to ${backupPath}`);
    console.log(`✓ Database backup created successfully`);
    console.log(`✓ Location: ${backupPath}\n`);

    process.exit(0);
  } catch (error) {
    logger.error('Backup failed:', error);
    console.error('\n✗ Backup failed:', error.message);
    process.exit(1);
  }
}

backup();
