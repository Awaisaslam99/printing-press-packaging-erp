import { MaterialPurchaseService } from '../services/material-purchase.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let materialPurchaseService = null;

function getMaterialPurchaseService() {
  if (!materialPurchaseService) {
    materialPurchaseService = new MaterialPurchaseService();
  }
  return materialPurchaseService;
}

export function createPurchase(req, res) {
  return (async () => {
    try {
      const purchase = await getMaterialPurchaseService().createPurchase(req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Material purchase recorded successfully', data: purchase });
    } catch (error) {
      logger.error('Failed to create material purchase:', error);
      return handleError(error, res);
    }
  })();
}

export function getPurchase(req, res) {
  return (async () => {
    try {
      const purchase = await getMaterialPurchaseService().getPurchase(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Material purchase retrieved successfully', data: purchase });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllPurchases(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, partnerId, materialId, jobId } = req.query;
      const purchases = await getMaterialPurchaseService().getAllPurchases({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        partnerId: partnerId ? parseInt(partnerId, 10) : null,
        materialId: materialId ? parseInt(materialId, 10) : null,
        jobId: jobId ? parseInt(jobId, 10) : null
      });
      return res.status(200).json({ success: true, message: 'Material purchases retrieved successfully', data: purchases });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updatePurchase(req, res) {
  return (async () => {
    try {
      const purchase = await getMaterialPurchaseService().updatePurchase(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Material purchase updated successfully', data: purchase });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deletePurchase(req, res) {
  return (async () => {
    try {
      await getMaterialPurchaseService().deletePurchase(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Material purchase deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
