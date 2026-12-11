import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as reportsController from '../controllers/reports.controller.js';

const router = Router();

router.use(authenticateToken);

router.get('/dashboard/metrics', reportsController.getDashboardMetrics);
router.get('/customer-ledger', reportsController.getCustomerLedger);
router.get('/vendor-ledger', reportsController.getVendorLedger);
router.get('/job-costing/:jobId', reportsController.getJobCosting);
router.get('/job-stats', reportsController.getJobStats);
router.get('/machine-production', reportsController.getMachineProduction);
router.get('/wastage', reportsController.getWastageReport);
router.get('/job-costing-ranked', reportsController.getJobCostingRanked);
router.get('/invoice-summary', reportsController.getInvoiceSummary);
router.get('/payments', reportsController.getPaymentsReport);
router.get('/expenses', reportsController.getExpensesReport);
router.get('/profit-loss', reportsController.getProfitLoss);
router.get('/summary', reportsController.getSummaryReport);
router.get('/outstanding-invoices', reportsController.getOutstandingInvoices);
router.get('/customers', reportsController.getCustomersReport);
router.get('/revenue', reportsController.getRevenueReport);
router.get('/daily/:date', reportsController.getDailyReport);
router.get('/monthly/:year/:month', reportsController.getMonthlyReport);

export default router;
