import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { initializeDatabase, runMigrations, closeDatabase } from '../src/config/database.js';
import logger from '../src/config/logger.js';

async function migrate() {
  try {
    logger.info('Starting database migrations...');
    console.log('\n▶ Running database migrations...\n');

    await initializeDatabase();
    await runMigrations();

    logger.info('Migrations completed successfully');
    console.log('✓ All migrations executed successfully\n');

    await closeDatabase();
    process.exit(0);
  } catch (error) {
    logger.error('Migration failed:', error);
    console.error('\n✗ Migration failed:', error.message);
    await closeDatabase();
    process.exit(1);
  }
}

migrate();
