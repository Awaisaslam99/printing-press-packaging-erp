import express from 'express';
import * as jobController from '../controllers/job.controller.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { jobSchemas, jobOperationSchemas } from '../validators/schemas.js';

const router = express.Router();

// Jobs
router.post('/', authenticateToken, authorize('admin', 'manager'), validateRequest(jobSchemas.create), jobController.createJob);
router.get('/', authenticateToken, jobController.getAllJobs);
router.get('/number/:jobNumber', authenticateToken, jobController.getJobByNumber);
router.get('/:id', authenticateToken, jobController.getJob);
router.put('/:id', authenticateToken, authorize('admin', 'manager'), validateRequest(jobSchemas.update), jobController.updateJob);
router.delete('/:id', authenticateToken, authorize('admin', 'manager'), jobController.deleteJob);

// Job operations (production history entries) - operators/managers can log production
router.post('/:id/operations', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(jobOperationSchemas.create), jobController.addJobOperation);
router.put('/operations/:opId', authenticateToken, authorize('admin', 'manager', 'accountant'), validateRequest(jobOperationSchemas.update), jobController.updateJobOperation);
router.delete('/operations/:opId', authenticateToken, authorize('admin', 'manager'), jobController.deleteJobOperation);

export default router;
