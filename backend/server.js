import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import app from './src/app.js';
import { config } from './src/config/environment.js';
import { initializeDatabase, runMigrations, closeDatabase } from './src/config/database.js';
import logger from './src/config/logger.js';
import { startBackupScheduler } from './src/services/db-backup-scheduler.service.js';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const PORT = config.app.port;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, 'public');
const indexHtmlPath = path.join(publicDir, 'index.html');

async function startServer() {
  try {
    logger.info(`Starting ${config.app.name} server...`);

    await initializeDatabase();
    await runMigrations();
    await startBackupScheduler();

    if (!fs.existsSync(indexHtmlPath)) {
      logger.warn(`Frontend build not found at ${indexHtmlPath}. Build the frontend and copy it into backend/public.`);
    }

    app.use(express.static(publicDir));

    app.get('*', (req, res, next) => {
      if (req.method !== 'GET') return next();
      if (req.path.startsWith('/api') || req.path === '/health') return next();
      if (path.extname(req.path)) return next();

      if (!fs.existsSync(indexHtmlPath)) {
        return res.status(503).type('text').send('Frontend is not built yet. Run frontend build and copy dist/ into backend/public/.');
      }

      return res.sendFile(indexHtmlPath);
    });

    const server = app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT} in ${config.app.env} mode`);
      console.log(`\n✓ Server started successfully`);
      console.log(`✓ API available at http://localhost:${PORT}`);
      console.log(`✓ Health check: http://localhost:${PORT}/health\n`);
    });

    process.on('SIGTERM', () => {
      logger.info('SIGTERM received, shutting down gracefully...');
      server.close(() => {
        closeDatabase();
        logger.info('Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      logger.info('SIGINT received, shutting down gracefully...');
      server.close(() => {
        closeDatabase();
        logger.info('Server closed');
        process.exit(0);
      });
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      // Don't exit the server, log and continue
      logger.error('Server continuing despite uncaught exception');
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
