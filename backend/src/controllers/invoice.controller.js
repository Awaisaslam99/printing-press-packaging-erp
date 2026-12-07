import { InvoiceService } from '../services/invoice.service.js';
import { handleError } from '../utils/errors.js';

let invoiceService = null;

function getInvoiceService() {
  if (!invoiceService) {
    invoiceService = new InvoiceService();
  }
  return invoiceService;
}

export async function createInvoice(req, res) {
  try {
    const data = req.body; // Use req.body instead of req.validatedData
    const userId = req.user.userId;
    const invoice = await getInvoiceService().createInvoice(data, userId);

    return res.status(201).json({
      success: true,
      message: 'Invoice created successfully',
      data: invoice
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getInvoice(req, res) {
  try {
    const { id } = req.params;
    const invoice = await getInvoiceService().getInvoice(parseInt(id, 10));

    return res.status(200).json({
      success: true,
      message: 'Invoice retrieved successfully',
      data: invoice
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getAllInvoices(req, res) {
  try {
    const { limit = 100, offset = 0 } = req.query;
    const invoices = await getInvoiceService().getAllInvoices({
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Invoices retrieved successfully',
      data: invoices,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getInvoicesByCustomer(req, res) {
  try {
    const { customerId } = req.params;
    const { limit = 100, offset = 0 } = req.query;
    const invoices = await getInvoiceService().getInvoicesByCustomer(parseInt(customerId, 10), {
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Customer invoices retrieved successfully',
      data: invoices,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateInvoice(req, res) {
  try {
    const { id } = req.params;
    const data = req.body;
    const invoice = await getInvoiceService().updateInvoice(parseInt(id, 10), data);

    return res.status(200).json({
      success: true,
      message: 'Invoice updated successfully',
      data: invoice
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deleteInvoice(req, res) {
  try {
    const { id } = req.params;
    await getInvoiceService().deleteInvoice(parseInt(id, 10));

    return res.status(200).json({
      success: true,
      message: 'Invoice deleted successfully'
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export function getOutstandingInvoices(req, res) {
  try {
    const invoices = getInvoiceService().getOutstandingInvoices();

    return res.status(200).json({
      success: true,
      message: 'Outstanding invoices retrieved successfully',
      data: invoices
    });
  } catch (error) {
    return handleError(error, res);
  }
}
