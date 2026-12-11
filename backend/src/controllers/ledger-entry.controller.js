import { LedgerEntryService } from '../services/ledger-entry.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let ledgerEntryService = null;

function getLedgerEntryService() {
  if (!ledgerEntryService) {
    ledgerEntryService = new LedgerEntryService();
  }
  return ledgerEntryService;
}

export function createEntry(req, res) {
  return (async () => {
    try {
      const entry = await getLedgerEntryService().createEntry(req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Ledger entry recorded successfully', data: entry });
    } catch (error) {
      logger.error('Failed to create ledger entry:', error);
      return handleError(error, res);
    }
  })();
}

export function getEntry(req, res) {
  return (async () => {
    try {
      const entry = await getLedgerEntryService().getEntry(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Ledger entry retrieved successfully', data: entry });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllEntries(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, customerId } = req.query;
      const entries = await getLedgerEntryService().getAllEntries({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        customerId: customerId ? parseInt(customerId, 10) : null
      });
      return res.status(200).json({ success: true, message: 'Ledger entries retrieved successfully', data: entries });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteEntry(req, res) {
  return (async () => {
    try {
      await getLedgerEntryService().deleteEntry(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Ledger entry deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
