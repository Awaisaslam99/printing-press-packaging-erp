import { PaymentService } from '../services/payment.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let paymentService = null;

function getPaymentService() {
  if (!paymentService) {
    paymentService = new PaymentService();
  }
  return paymentService;
}

export function recordPayment(req, res) {
  return (async () => {
    try {
      // Validate request structure
      if (!req || !req.user || !req.user.userId) {
        logger.error('Invalid request structure in recordPayment');
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      if (!req.validatedData) {
        logger.error('No validated data in recordPayment request');
        return res.status(400).json({
          success: false,
          message: 'Invalid payment data provided'
        });
      }

      const data = req.validatedData;
      const userId = req.user.userId;
      
      // Log payment attempt for debugging
      logger.info('Recording payment attempt:', {
        invoice_id: data.invoice_id,
        customer_id: data.customer_id,
        amount: data.amount,
        user_id: userId
      });

      const payment = await getPaymentService().recordPayment(data, userId);

      return res.status(201).json({
        success: true,
        message: 'Payment recorded successfully',
        data: payment
      });
    } catch (error) {
      // Enhanced error logging
      logger.error('Payment recording failed:', {
        error: error.message,
        stack: error.stack,
        userId: req.user?.userId,
        data: req.validatedData
      });
      
      return handleError(error, res);
    }
  })();
}

export function getPayment(req, res) {
  return (async () => {
    try {
      const { id } = req.params;
      const payment = await getPaymentService().getPayment(parseInt(id, 10));

      return res.status(200).json({
        success: true,
        message: 'Payment retrieved successfully',
        data: payment
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllPayments(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, startDate, endDate } = req.query;
      const options = {
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10)
      };
      
      // Add date range filters if provided
      if (startDate) {
        options.startDate = startDate;
      }
      if (endDate) {
        options.endDate = endDate;
      }
      
      const payments = await getPaymentService().getAllPayments(options);

      return res.status(200).json({
        success: true,
        message: 'Payments retrieved successfully',
        data: payments,
        pagination: { limit, offset }
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getPaymentsByInvoice(req, res) {
  return (async () => {
    try {
      const { invoiceId } = req.params;
      const { limit = 100, offset = 0 } = req.query;
      const payments = await getPaymentService().getPaymentsByInvoice(parseInt(invoiceId, 10), {
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10)
      });

      return res.status(200).json({
        success: true,
        message: 'Invoice payments retrieved successfully',
        data: payments,
        pagination: { limit, offset }
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getPaymentsByCustomer(req, res) {
  return (async () => {
    try {
      const { customerId } = req.params;
      const { limit = 100, offset = 0 } = req.query;
      const payments = await getPaymentService().getPaymentsByCustomer(parseInt(customerId, 10), {
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10)
      });

      return res.status(200).json({
        success: true,
        message: 'Customer payments retrieved successfully',
        data: payments,
        pagination: { limit, offset }
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updatePayment(req, res) {
  return (async () => {
    try {
      const { id } = req.params;
      const data = req.validatedData;
      const payment = await getPaymentService().updatePayment(parseInt(id, 10), data);

      return res.status(200).json({
        success: true,
        message: 'Payment updated successfully',
        data: payment
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deletePayment(req, res) {
  return (async () => {
    try {
      const { id } = req.params;
      await getPaymentService().deletePayment(parseInt(id, 10));

      return res.status(200).json({
        success: true,
        message: 'Payment deleted successfully'
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function reconcilePayment(req, res) {
  return (async () => {
    try {
      const { id } = req.params;
      const userId = req.user.userId;
      await getPaymentService().reconcilePayment(parseInt(id, 10), userId);

      return res.status(200).json({
        success: true,
        message: 'Payment reconciled successfully'
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getUnreconciledPayments(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const payments = await getPaymentService().getUnreconciledPayments({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10)
      });

      return res.status(200).json({
        success: true,
        message: 'Unreconciled payments retrieved successfully',
        data: payments,
        pagination: { limit, offset }
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getPaymentStatistics(req, res) {
  return (async () => {
    try {
      const { startDate, endDate } = req.query;
      const options = {};
      
      if (startDate) {
        options.startDate = startDate;
      }
      if (endDate) {
        options.endDate = endDate;
      }
      
      const statistics = await getPaymentService().getPaymentStatistics(options);

      return res.status(200).json({
        success: true,
        message: 'Payment statistics retrieved successfully',
        data: statistics
      });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
