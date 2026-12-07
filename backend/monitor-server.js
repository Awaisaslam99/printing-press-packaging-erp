#!/usr/bin/env node

import http from 'http';
import { config } from './src/config/environment.js';
import logger from './src/config/logger.js';

const SERVER_URL = `http://localhost:${config.app.port}`;
const HEALTH_ENDPOINT = `${SERVER_URL}/health`;
const CHECK_INTERVAL = 30000; // 30 seconds

let serverDownCount = 0;
const MAX_DOWN_COUNT = 3;

async function checkServerHealth() {
  try {
    const response = await fetch(HEALTH_ENDPOINT);
    
    if (response.ok) {
      const data = await response.json();
      logger.info('Server health check passed:', data);
      serverDownCount = 0; // Reset counter on successful check
    } else {
      logger.warn(`Server health check failed with status: ${response.status}`);
      serverDownCount++;
    }
  } catch (error) {
    logger.error('Server health check failed:', error.message);
    serverDownCount++;
  }

  if (serverDownCount >= MAX_DOWN_COUNT) {
    logger.error(`Server has been down for ${MAX_DOWN_COUNT} consecutive checks`);
    logger.error('Please check the server logs and restart if necessary');
    
    // You could add automatic restart logic here if needed
    // For now, just log the issue
  }
}

// Start health monitoring
logger.info('Starting server health monitoring...');
logger.info(`Checking server health every ${CHECK_INTERVAL / 1000} seconds`);

// Initial check
checkServerHealth();

// Set up periodic checks
setInterval(checkServerHealth, CHECK_INTERVAL);

// Handle graceful shutdown
process.on('SIGINT', () => {
  logger.info('Stopping health monitoring...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Stopping health monitoring...');
  process.exit(0);
});
