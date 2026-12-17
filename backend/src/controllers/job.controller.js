import { JobService } from '../services/job.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let jobService = null;

function getJobService() {
  if (!jobService) {
    jobService = new JobService();
  }
  return jobService;
}

export function createJob(req, res) {
  return (async () => {
    try {
      const job = await getJobService().createJob(req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Job created successfully', data: job });
    } catch (error) {
      logger.error('Failed to create job:', error);
      return handleError(error, res);
    }
  })();
}

export function getJob(req, res) {
  return (async () => {
    try {
      const job = await getJobService().getJob(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Job retrieved successfully', data: job });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getJobByNumber(req, res) {
  return (async () => {
    try {
      const job = await getJobService().getJobByNumber(req.params.jobNumber);
      return res.status(200).json({ success: true, message: 'Job retrieved successfully', data: job });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllJobs(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0, status, customerId, term, unbilled, includeInvoiced } = req.query;
      const jobs = await getJobService().getAllJobs({
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        status: status || '',
        customerId: customerId ? parseInt(customerId, 10) : null,
        term: term || '',
        unbilled: unbilled === 'true' || unbilled === '1',
        includeInvoiced: includeInvoiced === 'true' || includeInvoiced === '1'
      });
      return res.status(200).json({ success: true, message: 'Jobs retrieved successfully', data: jobs });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateJob(req, res) {
  return (async () => {
    try {
      const job = await getJobService().updateJob(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Job updated successfully', data: job });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteJob(req, res) {
  return (async () => {
    try {
      await getJobService().deleteJob(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Job deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function addJobOperation(req, res) {
  return (async () => {
    try {
      const operation = await getJobService().addJobOperation(parseInt(req.params.id, 10), req.validatedData || req.body, req.user?.userId);
      return res.status(201).json({ success: true, message: 'Operation logged successfully', data: operation });
    } catch (error) {
      logger.error('Failed to log job operation:', error);
      return handleError(error, res);
    }
  })();
}

export function updateJobOperation(req, res) {
  return (async () => {
    try {
      const operation = await getJobService().updateJobOperation(parseInt(req.params.opId, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Operation updated successfully', data: operation });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteJobOperation(req, res) {
  return (async () => {
    try {
      await getJobService().deleteJobOperation(parseInt(req.params.opId, 10));
      return res.status(200).json({ success: true, message: 'Operation deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
