import { VendorPaymentService } from '../services/vendor-payment.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let vendorPaymentService = null;

function getVendorPaymentService() {
  if (!vendorPaymentService) {
    vendorPaymentService = new VendorPaymentService();
  }
  return vendorPaymentService;
}

export function createPayment(req, res) {
  return (async () => {
    try {
      const payment = await getVendorPaymentService().createPayment(req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Vendor payment recorded successfully', data: payment });
    } catch (error) {
      logger.error('Failed to create vendor payment:', error);
      return handleError(error, res);
    }
  })();
}

export function getPayment(req, res) {
  return (async () => {
    try {
      const payment = await getVendorPaymentService().getPayment(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Vendor payment retrieved successfully', data: payment });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllPayments(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, partnerId, outsourcedTransactionId } = req.query;
      const payments = await getVendorPaymentService().getAllPayments({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        partnerId: partnerId ? parseInt(partnerId, 10) : null,
        outsourcedTransactionId: outsourcedTransactionId ? parseInt(outsourcedTransactionId, 10) : null
      });
      return res.status(200).json({ success: true, message: 'Vendor payments retrieved successfully', data: payments });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updatePayment(req, res) {
  return (async () => {
    try {
      const payment = await getVendorPaymentService().updatePayment(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Vendor payment updated successfully', data: payment });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deletePayment(req, res) {
  return (async () => {
    try {
      await getVendorPaymentService().deletePayment(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Vendor payment deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
