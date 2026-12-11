import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import os from 'os';
import { config } from './config/environment.js';
import logger from './config/logger.js';

import authRoutes from './routes/auth.routes.js';
import customerRoutes from './routes/customer.routes.js';
import invoiceRoutes from './routes/invoice.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import expenseRoutes from './routes/expense.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import machineRoutes from './routes/machine.routes.js';
import operatorRoutes from './routes/operator.routes.js';
import operationRoutes from './routes/operation.routes.js';
import dieRoutes from './routes/die.routes.js';
import partnerRoutes from './routes/partner.routes.js';
import materialRoutes from './routes/material.routes.js';
import jobRoutes from './routes/job.routes.js';
import materialPurchaseRoutes from './routes/material-purchase.routes.js';
import materialConsumptionRoutes from './routes/material-consumption.routes.js';
import outsourcedTransactionRoutes from './routes/outsourced-transaction.routes.js';
import vendorPaymentRoutes from './routes/vendor-payment.routes.js';
import ledgerEntryRoutes from './routes/ledger-entry.routes.js';
import { maintenanceGuard } from './middleware/maintenance.js';

const app = express();

app.use(cors({
  origin: config.cors.origin,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date(),
    environment: config.app.env
  });
});

app.get('/api/system/mobile-link', (req, res) => {
  try {
    const nets = os.networkInterfaces();
    const ipv4 = [];

    for (const name of Object.keys(nets)) {
      const addrs = nets[name] || [];
      for (const addr of addrs) {
        if (addr && addr.family === 'IPv4' && !addr.internal) {
          ipv4.push({ name, address: addr.address });
        }
      }
    }

    const port = config.app.port;
    const urls = ipv4.map((a) => `http://${a.address}:${port}`);

    res.status(200).json({
      success: true,
      data: {
        port,
        addresses: ipv4,
        urls
      }
    });
  } catch (error) {
    logger.error('Failed to compute mobile link:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to compute mobile link'
    });
  }
});

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.use('/api', maintenanceGuard);

app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/machines', machineRoutes);
app.use('/api/operators', operatorRoutes);
app.use('/api/operations', operationRoutes);
app.use('/api/dies', dieRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/material-purchases', materialPurchaseRoutes);
app.use('/api/material-consumption', materialConsumptionRoutes);
app.use('/api/outsourced-transactions', outsourcedTransactionRoutes);
app.use('/api/vendor-payments', vendorPaymentRoutes);
app.use('/api/ledger-entries', ledgerEntryRoutes);

app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) {
    return next();
  }

  logger.warn(`Route not found: ${req.method} ${req.path}`);
  return res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path
  });
});

// Global error recovery middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  logger.error('Error stack:', err.stack);
  
  // Don't crash the server, always return a response
  try {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: config.app.env === 'development' ? err.message : undefined,
      timestamp: new Date()
    });
  } catch (responseError) {
    logger.error('Error sending error response:', responseError);
    // If we can't even send an error response, just end the request
    if (!res.headersSent) {
      res.end();
    }
  }
});

// Add a safety net for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  logger.error('Promise rejection details:', {
    reason: reason?.message || reason,
    stack: reason?.stack,
    promise: promise.toString()
  });
  // Don't crash the server
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  logger.error('Exception stack:', error.stack);
  // Don't crash the server
});

export default app;
