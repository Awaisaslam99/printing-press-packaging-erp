import { JobRepository } from '../repositories/job.repository.js';
import { JobOperationRepository } from '../repositories/job-operation.repository.js';
import { CustomerRepository } from '../repositories/customer.repository.js';
import { InvoiceRepository } from '../repositories/invoice.repository.js';
import { OperationRepository } from '../repositories/operation.repository.js';
import { MachineRepository } from '../repositories/machine.repository.js';
import { OperatorRepository } from '../repositories/operator.repository.js';
import { DieRepository } from '../repositories/die.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class JobService {
  constructor() {
    this.jobRepository = new JobRepository();
    this.jobOperationRepository = new JobOperationRepository();
    this.customerRepository = new CustomerRepository();
    this.invoiceRepository = new InvoiceRepository();
    this.operationRepository = new OperationRepository();
    this.machineRepository = new MachineRepository();
    this.operatorRepository = new OperatorRepository();
    this.dieRepository = new DieRepository();
  }

  async createJob(data, userId) {
    if (!data || !data.customer_id) {
      throw new ValidationError('Customer is required to create a job');
    }
    if (!data.title || !data.title.trim()) {
      throw new ValidationError('Job title is required');
    }

    const customer = await this.customerRepository.findById(data.customer_id);
    if (!customer) {
      throw new NotFoundError('Customer');
    }

    const jobNumber = await this.jobRepository.getNextJobNumber();

    const job = await this.jobRepository.create({
      job_number: jobNumber,
      customer_id: data.customer_id,
      title: data.title.trim(),
      description: data.description || null,
      quantity: data.quantity !== undefined && data.quantity !== null && data.quantity !== '' ? Number(data.quantity) : null,
      specifications: data.specifications || null,
      // Every job starts Pending - production must be explicitly started
      // (see updateJob) rather than a job arriving pre-set to another status.
      status: 'pending',
      job_date: data.job_date || new Date().toISOString().slice(0, 10),
      due_date: data.due_date || null,
      notes: data.notes || null,
      created_by: userId || null
    });

    if (data.operation_ids !== undefined) {
      await this.jobRepository.setRequiredOperations(job.id, data.operation_ids);
    }

    logger.info(`Job created: ${job.job_number} for customer ${data.customer_id}`);
    return this.formatJob(job);
  }

  // The single Job-ID screen per BRD Section 2: customer, every operation in
  // sequence, completed/pending breakdown, total wastage, current status.
  async getJob(jobId) {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job');
    }
    return this.buildJobDetail(job);
  }

  async getJobByNumber(jobNumber) {
    const job = await this.jobRepository.findByNumber(jobNumber);
    if (!job) {
      throw new NotFoundError('Job');
    }
    return this.buildJobDetail(job);
  }

  async buildJobDetail(job) {
    const customer = await this.customerRepository.findById(job.customer_id);
    const operationRows = await this.jobOperationRepository.findByJob(job.id);
    const requiredOperationIds = await this.jobRepository.getRequiredOperationIds(job.id);
    const requiredOperationsUnsorted = requiredOperationIds.length
      ? await Promise.all(requiredOperationIds.map((id) => this.operationRepository.findById(id)))
      : [];
    // Item 36: the Production Plan is a sequence - always show required
    // operations in their master sort_order, not in whatever order they
    // happened to be selected/assigned in.
    const requiredOperations = requiredOperationsUnsorted
      .filter(Boolean)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || a.name.localeCompare(b.name));

    // Pending operations are scoped to what was explicitly assigned to this
    // job (see job_required_operations / item 29), not every active master
    // Operation - a job with nothing assigned shows nothing pending.
    const loggedOperationIds = new Set(operationRows.map((r) => r.operation_id));
    const pendingOperations = requiredOperations
      .filter((op) => !loggedOperationIds.has(op.id))
      .map((op) => ({ id: op.id, name: op.name, sort_order: op.sort_order }));

    const totals = operationRows.reduce(
      (acc, r) => {
        acc.total_processed += Number(r.quantity_processed || 0);
        acc.total_rejected += Number(r.rejected_quantity || 0);
        acc.total_wastage += Number(r.wastage_quantity || 0);
        return acc;
      },
      { total_processed: 0, total_rejected: 0, total_wastage: 0 }
    );

    let invoice = null;
    if (job.invoice_id) {
      invoice = await this.invoiceRepository.findById(job.invoice_id);
    }

    return {
      ...this.formatJob(job),
      customer: customer
        ? { id: customer.id, name: customer.name, business_name: customer.business_name, mobile: customer.mobile }
        : null,
      invoice: invoice
        ? { id: invoice.id, invoice_number: invoice.invoice_number, total_amount: invoice.total_amount, payment_status: invoice.payment_status }
        : null,
      operations: operationRows.map((r) => ({
        id: r.id,
        operation_id: r.operation_id,
        operation_name: r.operation_name,
        cost_rate: Number(r.cost_rate || 0),
        operator_id: r.operator_id,
        operator_name: r.operator_name,
        machine_id: r.machine_id,
        machine_name: r.machine_name,
        die_id: r.die_id,
        die_number: r.die_number,
        operation_date: r.operation_date,
        quantity_processed: Number(r.quantity_processed || 0),
        rejected_quantity: Number(r.rejected_quantity || 0),
        wastage_quantity: Number(r.wastage_quantity || 0),
        status: r.status,
        notes: r.notes
      })),
      pending_operations: pendingOperations,
      required_operation_ids: requiredOperationIds,
      required_operations: requiredOperations.filter(Boolean).map((op) => ({ id: op.id, name: op.name })),
      completed_operations: operationRows.filter((r) => r.status === 'done').map((r) => r.operation_name),
      totals
    };
  }

  async getAllJobs(options = {}) {
    const jobs = await this.jobRepository.search(options);
    return jobs.map((j) => ({
      ...this.formatJob(j),
      customer_name: j.customer_business_name || j.customer_name
    }));
  }

  async updateJob(jobId, data) {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job');
    }

    if (data.invoice_id) {
      const invoice = await this.invoiceRepository.findById(data.invoice_id);
      if (!invoice) {
        throw new NotFoundError('Invoice');
      }
    }

    // Item 31: "invoiced" is set automatically when an invoice is generated
    // from this job (see invoice.service.js createInvoice) - it isn't a
    // status a user picks by hand, since that would close a job without
    // actually billing it.
    if (data.status === 'invoiced' && job.status !== 'invoiced') {
      throw new ValidationError('Jobs are marked Invoiced automatically when an invoice is generated for them.');
    }

    // Item 28: completion must be earned. A job can only move to "done" once
    // every operation assigned to it (job_required_operations) has a logged
    // job_operations entry marked done - otherwise accidental/early
    // completion would hide genuinely pending production work.
    if (data.status === 'done' && job.status !== 'done') {
      const requiredOperationIds = await this.jobRepository.getRequiredOperationIds(jobId);
      if (requiredOperationIds.length === 0) {
        throw new ValidationError('Assign the operations required for this job before marking it complete.');
      }
      const operationRows = await this.jobOperationRepository.findByJob(jobId);
      const doneOperationIds = new Set(operationRows.filter((r) => r.status === 'done').map((r) => r.operation_id));
      const incomplete = requiredOperationIds.filter((id) => !doneOperationIds.has(id));
      if (incomplete.length > 0) {
        throw new ValidationError('Cannot mark this job complete - it still has pending required operations.');
      }
    }

    const updateData = {};
    if (data.customer_id !== undefined) updateData.customer_id = data.customer_id;
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.quantity !== undefined) updateData.quantity = data.quantity !== null && data.quantity !== '' ? Number(data.quantity) : null;
    if (data.specifications !== undefined) updateData.specifications = data.specifications;
    if (data.invoice_id !== undefined) updateData.invoice_id = data.invoice_id;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.job_date !== undefined) updateData.job_date = data.job_date;
    if (data.due_date !== undefined) updateData.due_date = data.due_date;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.jobRepository.update(jobId, updateData);

    if (data.operation_ids !== undefined) {
      await this.jobRepository.setRequiredOperations(jobId, data.operation_ids);
    }

    logger.info(`Job updated: ${jobId}`);
    return this.formatJob(updated);
  }

  async deleteJob(jobId) {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job');
    }

    await this.jobRepository.delete(jobId);
    logger.info(`Job deleted: ${jobId}`);
    return true;
  }

  async addJobOperation(jobId, data, userId) {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job');
    }

    if (!data || !data.operation_id) {
      throw new ValidationError('An operation is required');
    }

    // Item 28: a job sitting in "pending" hasn't had production started yet -
    // require the explicit status change to in_progress first, so operation
    // logs can't silently accrue on work that was never started.
    if (job.status === 'pending') {
      throw new ValidationError('Start production on this job (set status to In Progress) before logging operations.');
    }

    const operation = await this.operationRepository.findById(data.operation_id);
    if (!operation) {
      throw new NotFoundError('Operation');
    }

    if (data.operator_id) {
      const operator = await this.operatorRepository.findById(data.operator_id);
      if (!operator) {
        throw new NotFoundError('Operator');
      }
    }

    if (data.machine_id) {
      const machine = await this.machineRepository.findById(data.machine_id);
      if (!machine) {
        throw new NotFoundError('Machine');
      }
    }

    if (data.die_id) {
      const die = await this.dieRepository.findById(data.die_id);
      if (!die) {
        throw new NotFoundError('Die');
      }
    }

    const jobOperation = await this.jobOperationRepository.create({
      job_id: jobId,
      operation_id: data.operation_id,
      // Snapshot the operation's name/cost_rate as they stand right now, so
      // a later edit to the master Operation record can never rewrite this
      // job's historical record or cost (see migration 016).
      operation_name_snapshot: operation.name,
      cost_rate_snapshot: Number(operation.cost_rate || 0),
      operator_id: data.operator_id || null,
      machine_id: data.machine_id || null,
      die_id: data.die_id || null,
      operation_date: data.operation_date || new Date().toISOString().slice(0, 10),
      quantity_processed: Number(data.quantity_processed || 0),
      rejected_quantity: Number(data.rejected_quantity || 0),
      wastage_quantity: Number(data.wastage_quantity || 0),
      status: data.status || 'pending',
      notes: data.notes || null,
      created_by: userId || null
    });

    logger.info(`Operation ${operation.name} logged for job ${job.job_number}`);
    return jobOperation;
  }

  async updateJobOperation(jobOperationId, data) {
    const jobOperation = await this.jobOperationRepository.findById(jobOperationId);
    if (!jobOperation) {
      throw new NotFoundError('Job operation');
    }

    const updateData = {};
    if (data.operator_id !== undefined) updateData.operator_id = data.operator_id;
    if (data.machine_id !== undefined) updateData.machine_id = data.machine_id;
    if (data.die_id !== undefined) updateData.die_id = data.die_id;
    if (data.operation_date !== undefined) updateData.operation_date = data.operation_date;
    if (data.quantity_processed !== undefined) updateData.quantity_processed = Number(data.quantity_processed);
    if (data.rejected_quantity !== undefined) updateData.rejected_quantity = Number(data.rejected_quantity);
    if (data.wastage_quantity !== undefined) updateData.wastage_quantity = Number(data.wastage_quantity);
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const updated = await this.jobOperationRepository.update(jobOperationId, updateData);
    logger.info(`Job operation updated: ${jobOperationId}`);
    return updated;
  }

  async deleteJobOperation(jobOperationId) {
    const jobOperation = await this.jobOperationRepository.findById(jobOperationId);
    if (!jobOperation) {
      throw new NotFoundError('Job operation');
    }

    await this.jobOperationRepository.delete(jobOperationId);
    logger.info(`Job operation deleted: ${jobOperationId}`);
    return true;
  }

  formatJob(job) {
    return {
      id: job.id,
      job_number: job.job_number,
      customer_id: job.customer_id,
      title: job.title,
      description: job.description,
      quantity: job.quantity !== null && job.quantity !== undefined ? Number(job.quantity) : null,
      specifications: job.specifications,
      invoice_id: job.invoice_id,
      status: job.status,
      job_date: job.job_date,
      due_date: job.due_date,
      notes: job.notes,
      created_at: job.created_at,
      updated_at: job.updated_at
    };
  }
}

export default JobService;
