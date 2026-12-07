import { PartnerService } from '../services/partner.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let partnerService = null;

function getPartnerService() {
  if (!partnerService) {
    partnerService = new PartnerService();
  }
  return partnerService;
}

export function createPartner(req, res) {
  return (async () => {
    try {
      const partner = await getPartnerService().createPartner(req.validatedData || req.body);
      return res.status(201).json({ success: true, message: 'Partner created successfully', data: partner });
    } catch (error) {
      logger.error('Failed to create partner:', error);
      return handleError(error, res);
    }
  })();
}

export function getPartner(req, res) {
  return (async () => {
    try {
      const partner = await getPartnerService().getPartner(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Partner retrieved successfully', data: partner });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllPartners(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, search = '' } = req.query;
      const partners = await getPartnerService().getAllPartners({ limit: parseInt(limit, 10), offset: parseInt(offset, 10), search });
      return res.status(200).json({ success: true, message: 'Partners retrieved successfully', data: partners });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updatePartner(req, res) {
  return (async () => {
    try {
      const partner = await getPartnerService().updatePartner(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Partner updated successfully', data: partner });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deletePartner(req, res) {
  return (async () => {
    try {
      await getPartnerService().deletePartner(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Partner deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
