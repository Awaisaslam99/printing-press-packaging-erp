import ReportsService from '../services/reports.service.js';
import { handleError } from '../utils/errors.js';

let reportsService = null;

function getReportsService() {
  if (!reportsService) {
    reportsService = new ReportsService();
  }
  return reportsService;
}

export async function getDashboardMetrics(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getDashboardMetrics(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Dashboard metrics retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getCustomerLedger(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getCustomerLedger(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Customer ledger retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getInvoiceSummary(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getInvoiceSummary(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Invoice summary retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getPaymentsReport(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getPaymentsReport(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Payments report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getExpensesReport(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getExpensesReport(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Expenses report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getProfitLoss(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getProfitLoss(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Profit & loss report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getSummaryReport(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getSummaryReport(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Summary report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getOutstandingInvoices(req, res) {
  try {
    const data = await getReportsService().getOutstandingInvoices();
    return res.status(200).json({
      success: true,
      message: 'Outstanding invoices retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getCustomersReport(req, res) {
  try {
    const data = await getReportsService().getCustomersReport();
    return res.status(200).json({
      success: true,
      message: 'Customers report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getRevenueReport(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getRevenueReport(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Revenue report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getDailyReport(req, res) {
  try {
    const { date } = req.params;
    const data = await getReportsService().getDailyReport(date);
    return res.status(200).json({
      success: true,
      message: 'Daily report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMonthlyReport(req, res) {
  try {
    const { year, month } = req.params;
    const data = await getReportsService().getMonthlyReport(year, month);
    return res.status(200).json({
      success: true,
      message: 'Monthly report retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getVendorLedger(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getVendorLedger(startDate, endDate);
    return res.status(200).json({
      success: true,
      message: 'Vendor ledger retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getJobCosting(req, res) {
  try {
    const data = await getReportsService().getJobCosting(parseInt(req.params.jobId, 10));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    return res.status(200).json({
      success: true,
      message: 'Job costing retrieved successfully',
      data
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getJobStats(req, res) {
  try {
    const data = await getReportsService().getJobStats();
    return res.status(200).json({ success: true, message: 'Job stats retrieved successfully', data });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMachineProduction(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getMachineProduction(startDate, endDate);
    return res.status(200).json({ success: true, message: 'Machine production retrieved successfully', data });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getWastageReport(req, res) {
  try {
    const { startDate, endDate } = req.query;
    const data = await getReportsService().getWastageReport(startDate, endDate);
    return res.status(200).json({ success: true, message: 'Wastage report retrieved successfully', data });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getJobCostingRanked(req, res) {
  try {
    const { limit = 5 } = req.query;
    const data = await getReportsService().getJobCostingRanked(parseInt(limit, 10));
    return res.status(200).json({ success: true, message: 'Job costing ranking retrieved successfully', data });
  } catch (error) {
    return handleError(error, res);
  }
}
