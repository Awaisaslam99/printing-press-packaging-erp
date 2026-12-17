import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Plus, Edit2, Trash2, CheckCircle, Clock, PauseCircle, XCircle,
  Loader2, FileText, User, Calendar, ClipboardList, AlertTriangle, Save, Package, Briefcase
} from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { jobService } from '../services/jobService';
import { operationService, operatorService, machineService, dieService, materialService, partnerService } from '../services/productionService';
import { materialPurchaseService, materialConsumptionService, outsourcedTransactionService, vendorPaymentService, getJobCosting } from '../services/inventoryService';
import { DollarSign } from 'lucide-react';

const STATUS_OPTIONS = ['pending', 'in_progress', 'done', 'on_hold', 'cancelled'];
const OP_STATUS_OPTIONS = ['pending', 'in_progress', 'done', 'on_hold'];

const toDateInputValue = (value) => {
  if (!value) return new Date().toISOString().split('T')[0];
  const date = new Date(value);
  if (isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  return date.toISOString().split('T')[0];
};

const statusBadge = (status) => {
  const map = {
    pending: { label: 'Pending', icon: Clock, className: 'badge-warning' },
    in_progress: { label: 'In Progress', icon: Loader2, className: 'badge-blue' },
    done: { label: 'Done', icon: CheckCircle, className: 'badge-success' },
    on_hold: { label: 'On Hold', icon: PauseCircle, className: 'badge-warning' },
    cancelled: { label: 'Cancelled', icon: XCircle, className: 'badge-danger' },
    invoiced: { label: 'Invoiced / Closed', icon: Briefcase, className: 'badge-blue' }
  };
  return map[status] || map.pending;
};

const emptyOpForm = {
  operation_id: '',
  operator_id: '',
  machine_id: '',
  die_id: '',
  operation_date: new Date().toISOString().split('T')[0],
  quantity_processed: '',
  rejected_quantity: '',
  wastage_quantity: '',
  status: 'done',
  notes: ''
};

const emptyConsumptionForm = {
  material_id: '',
  purchase_id: '',
  operation_id: '',
  quantity_used: '',
  quantity_returned: '',
  quantity_wastage: '',
  consumption_date: new Date().toISOString().split('T')[0],
  notes: ''
};

const emptyOutsourcedForm = {
  partner_id: '',
  material_ownership: 'our_stock',
  material_id: '',
  paper_type: '',
  gsm: '',
  quantity_supplied: '',
  sheets_sent: '',
  sheets_returned: '',
  processing_charges: '',
  date_sent: new Date().toISOString().split('T')[0],
  date_received: '',
  status: 'sent',
  notes: ''
};

const emptyPaymentForm = {
  amount: '',
  payment_date: new Date().toISOString().split('T')[0],
  payment_method: 'cash',
  reference_number: '',
  notes: ''
};

const JobDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [operations, setOperations] = useState([]);
  const [operators, setOperators] = useState([]);
  const [machines, setMachines] = useState([]);
  const [dies, setDies] = useState([]);

  const [showLogModal, setShowLogModal] = useState(false);
  const [editingOp, setEditingOp] = useState(null);
  const [opForm, setOpForm] = useState(emptyOpForm);
  const [opFormError, setOpFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [jobStatus, setJobStatus] = useState('pending');
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

  const [showOperationsModal, setShowOperationsModal] = useState(false);
  const [requiredOpIds, setRequiredOpIds] = useState([]);
  const [savingOperations, setSavingOperations] = useState(false);

  const [deleteOpTarget, setDeleteOpTarget] = useState(null);

  const [materials, setMaterials] = useState([]);
  const [partners, setPartners] = useState([]);
  const [consumption, setConsumption] = useState([]);
  const [outsourced, setOutsourced] = useState([]);
  const [purchaseBatches, setPurchaseBatches] = useState([]);

  const [showConsumptionModal, setShowConsumptionModal] = useState(false);
  const [consumptionForm, setConsumptionForm] = useState(emptyConsumptionForm);
  const [consumptionError, setConsumptionError] = useState('');
  const [savingConsumption, setSavingConsumption] = useState(false);
  const [deleteConsumptionTarget, setDeleteConsumptionTarget] = useState(null);

  const [showOutsourcedModal, setShowOutsourcedModal] = useState(false);
  const [outsourcedForm, setOutsourcedForm] = useState(emptyOutsourcedForm);
  const [outsourcedError, setOutsourcedError] = useState('');
  const [savingOutsourced, setSavingOutsourced] = useState(false);
  const [deleteOutsourcedTarget, setDeleteOutsourcedTarget] = useState(null);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [paymentError, setPaymentError] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentHistoryTarget, setPaymentHistoryTarget] = useState(null);

  const [costing, setCosting] = useState(null);

  const fetchInventoryData = useCallback(async () => {
    try {
      const [consumptionRes, outsourcedRes, costingRes] = await Promise.all([
        materialConsumptionService.getByJob(id),
        outsourcedTransactionService.getByJob(id),
        getJobCosting(id)
      ]);
      setConsumption(consumptionRes.data || []);
      setOutsourced(outsourcedRes.data || []);
      setCosting(costingRes.data || null);
    } catch (err) {
      console.error('Failed to load job inventory data:', err);
    }
  }, [id]);

  useEffect(() => {
    fetchInventoryData();
  }, [fetchInventoryData]);

  const fetchJob = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await jobService.getById(id);
      setJob(data.data);
      setJobStatus(data.data?.status || 'pending');
    } catch (err) {
      console.error('Failed to fetch job:', err);
      setError(err?.response?.data?.message || 'Failed to load job');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  useEffect(() => {
    const loadMasterData = async () => {
      try {
        const [opsRes, operatorsRes, machinesRes, diesRes, materialsRes, partnersRes] = await Promise.all([
          operationService.getActive(),
          operatorService.getActive(),
          machineService.getActive(),
          dieService.getActive(),
          materialService.getAll({ limit: 500 }),
          partnerService.getAll({ limit: 500 })
        ]);
        setOperations(opsRes.data || []);
        setOperators(operatorsRes.data || []);
        setMachines(machinesRes.data || []);
        setDies(diesRes.data || []);
        setMaterials(materialsRes.data || []);
        setPartners(partnersRes.data || []);
      } catch (err) {
        console.error('Failed to load production master data:', err);
      }
    };
    loadMasterData();
  }, []);

  useEffect(() => {
    const loadBatches = async () => {
      if (!consumptionForm.material_id) {
        setPurchaseBatches([]);
        return;
      }
      try {
        const res = await materialPurchaseService.getAll({ materialId: consumptionForm.material_id, limit: 500 });
        setPurchaseBatches((res.data || []).filter((p) => Number(p.remaining_quantity) > 0));
      } catch (err) {
        console.error('Failed to load purchase batches:', err);
      }
    };
    loadBatches();
  }, [consumptionForm.material_id]);

  const resetOpForm = () => {
    setOpForm(emptyOpForm);
    setOpFormError('');
    setEditingOp(null);
  };

  const openLogModal = (operationIdPreset = '') => {
    resetOpForm();
    if (operationIdPreset) {
      setOpForm((prev) => ({ ...prev, operation_id: String(operationIdPreset) }));
    }
    setShowLogModal(true);
  };

  const openEditOpModal = (op) => {
    setEditingOp(op);
    setOpForm({
      operation_id: String(op.operation_id),
      operator_id: op.operator_id ? String(op.operator_id) : '',
      machine_id: op.machine_id ? String(op.machine_id) : '',
      die_id: op.die_id ? String(op.die_id) : '',
      operation_date: toDateInputValue(op.operation_date),
      quantity_processed: op.quantity_processed ?? '',
      rejected_quantity: op.rejected_quantity ?? '',
      wastage_quantity: op.wastage_quantity ?? '',
      status: op.status || 'done',
      notes: op.notes || ''
    });
    setOpFormError('');
    setShowLogModal(true);
  };

  const handleSaveOperation = async () => {
    try {
      if (!opForm.operation_id) {
        setOpFormError('Please select an operation');
        return;
      }
      setSaving(true);
      setOpFormError('');

      const payload = {
        operator_id: opForm.operator_id ? Number(opForm.operator_id) : null,
        machine_id: opForm.machine_id ? Number(opForm.machine_id) : null,
        die_id: opForm.die_id ? Number(opForm.die_id) : null,
        operation_date: opForm.operation_date,
        quantity_processed: Number(opForm.quantity_processed || 0),
        rejected_quantity: Number(opForm.rejected_quantity || 0),
        wastage_quantity: Number(opForm.wastage_quantity || 0),
        status: opForm.status,
        notes: opForm.notes || null
      };

      if (editingOp) {
        await jobService.updateOperation(editingOp.id, payload);
      } else {
        await jobService.addOperation(job.id, { ...payload, operation_id: Number(opForm.operation_id) });
      }

      setShowLogModal(false);
      resetOpForm();
      fetchJob();
    } catch (err) {
      console.error('Failed to save operation:', err);
      setOpFormError(err?.response?.data?.message || 'Failed to save operation');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOperation = async () => {
    if (!deleteOpTarget) return;
    try {
      await jobService.deleteOperation(deleteOpTarget.id);
      setDeleteOpTarget(null);
      fetchJob();
    } catch (err) {
      console.error('Failed to delete operation:', err);
    }
  };

  const openConsumptionModal = () => {
    setConsumptionForm(emptyConsumptionForm);
    setConsumptionError('');
    setShowConsumptionModal(true);
  };

  const handleSaveConsumption = async () => {
    try {
      // Item 34: job (always set here) and material/batch, date and a
      // positive quantity used are required - everything else stays optional.
      if (!consumptionForm.material_id) {
        setConsumptionError('Please select a material');
        return;
      }
      if (!consumptionForm.consumption_date) {
        setConsumptionError('Please select a date');
        return;
      }
      if (!(Number(consumptionForm.quantity_used) > 0)) {
        setConsumptionError('Please enter a quantity used greater than zero');
        return;
      }
      setSavingConsumption(true);
      setConsumptionError('');

      await materialConsumptionService.create({
        job_id: Number(id),
        material_id: Number(consumptionForm.material_id),
        purchase_id: consumptionForm.purchase_id ? Number(consumptionForm.purchase_id) : null,
        // Item 35: optional link to one of the job's own required operations.
        operation_id: consumptionForm.operation_id ? Number(consumptionForm.operation_id) : null,
        quantity_used: Number(consumptionForm.quantity_used || 0),
        quantity_returned: Number(consumptionForm.quantity_returned || 0),
        quantity_wastage: Number(consumptionForm.quantity_wastage || 0),
        consumption_date: consumptionForm.consumption_date,
        notes: consumptionForm.notes || null
      });

      setShowConsumptionModal(false);
      fetchInventoryData();
    } catch (err) {
      console.error('Failed to log material consumption:', err);
      setConsumptionError(err?.response?.data?.message || 'Failed to log material use');
    } finally {
      setSavingConsumption(false);
    }
  };

  const handleDeleteConsumption = async () => {
    if (!deleteConsumptionTarget) return;
    try {
      await materialConsumptionService.delete(deleteConsumptionTarget.id);
      setDeleteConsumptionTarget(null);
      fetchInventoryData();
    } catch (err) {
      console.error('Failed to delete material consumption:', err);
    }
  };

  const openOutsourcedModal = () => {
    setOutsourcedForm(emptyOutsourcedForm);
    setOutsourcedError('');
    setShowOutsourcedModal(true);
  };

  const handleSaveOutsourced = async () => {
    try {
      // Item 33: job and date are always present here (job detail page,
      // defaulted date), so only the fields the form can actually leave
      // blank need checking.
      if (!outsourcedForm.partner_id) {
        setOutsourcedError('Please select a partner');
        return;
      }
      if (!outsourcedForm.paper_type || !outsourcedForm.paper_type.trim()) {
        setOutsourcedError('Please describe the work or material being outsourced');
        return;
      }
      if (outsourcedForm.processing_charges === '' || outsourcedForm.processing_charges === null) {
        setOutsourcedError('Please enter the processing charges');
        return;
      }
      const hasQuantity = Number(outsourcedForm.quantity_supplied || 0) > 0;
      const hasSheets = Number(outsourcedForm.sheets_sent || 0) > 0 || Number(outsourcedForm.sheets_returned || 0) > 0;
      if (!hasQuantity && !hasSheets) {
        setOutsourcedError('Please enter a quantity supplied or sheets sent/returned');
        return;
      }
      setSavingOutsourced(true);
      setOutsourcedError('');

      await outsourcedTransactionService.create({
        job_id: Number(id),
        partner_id: Number(outsourcedForm.partner_id),
        material_ownership: outsourcedForm.material_ownership,
        material_id: outsourcedForm.material_id ? Number(outsourcedForm.material_id) : null,
        paper_type: outsourcedForm.paper_type || null,
        gsm: outsourcedForm.gsm || null,
        quantity_supplied: Number(outsourcedForm.quantity_supplied || 0),
        sheets_sent: Number(outsourcedForm.sheets_sent || 0),
        sheets_returned: Number(outsourcedForm.sheets_returned || 0),
        processing_charges: Number(outsourcedForm.processing_charges || 0),
        date_sent: outsourcedForm.date_sent,
        date_received: outsourcedForm.date_received || null,
        status: outsourcedForm.status,
        notes: outsourcedForm.notes || null
      });

      setShowOutsourcedModal(false);
      fetchInventoryData();
    } catch (err) {
      console.error('Failed to log outsourced transaction:', err);
      setOutsourcedError(err?.response?.data?.message || 'Failed to log outsourced work');
    } finally {
      setSavingOutsourced(false);
    }
  };

  const handleDeleteOutsourced = async () => {
    if (!deleteOutsourcedTarget) return;
    try {
      await outsourcedTransactionService.delete(deleteOutsourcedTarget.id);
      setDeleteOutsourcedTarget(null);
      fetchInventoryData();
    } catch (err) {
      console.error('Failed to delete outsourced transaction:', err);
    }
  };

  const openPaymentModal = (transaction) => {
    setPaymentTarget(transaction);
    setPaymentForm(emptyPaymentForm);
    setPaymentError('');
    setShowPaymentModal(true);
  };

  const handleSavePayment = async () => {
    try {
      if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
        setPaymentError('Please enter an amount greater than zero');
        return;
      }
      setSavingPayment(true);
      setPaymentError('');

      await vendorPaymentService.create({
        partner_id: paymentTarget.partner_id,
        outsourced_transaction_id: paymentTarget.id,
        amount: Number(paymentForm.amount),
        payment_date: paymentForm.payment_date,
        payment_method: paymentForm.payment_method,
        reference_number: paymentForm.reference_number || null,
        notes: paymentForm.notes || null
      });

      setShowPaymentModal(false);
      setPaymentTarget(null);
      fetchInventoryData();
    } catch (err) {
      console.error('Failed to record vendor payment:', err);
      setPaymentError(err?.response?.data?.message || 'Failed to record payment');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleUpdateJobStatus = async () => {
    try {
      setSavingStatus(true);
      setStatusError('');
      await jobService.update(job.id, { status: jobStatus });
      setShowStatusModal(false);
      fetchJob();
    } catch (err) {
      console.error('Failed to update job status:', err);
      setStatusError(err?.response?.data?.message || 'Failed to update job status');
    } finally {
      setSavingStatus(false);
    }
  };

  const openOperationsModal = () => {
    setRequiredOpIds(job.required_operation_ids || []);
    setShowOperationsModal(true);
  };

  const toggleRequiredOp = (opId) => {
    setRequiredOpIds((prev) => (prev.includes(opId) ? prev.filter((id) => id !== opId) : [...prev, opId]));
  };

  const handleSaveOperationsList = async () => {
    try {
      setSavingOperations(true);
      await jobService.update(job.id, { operation_ids: requiredOpIds });
      setShowOperationsModal(false);
      fetchJob();
    } catch (err) {
      console.error('Failed to update required operations:', err);
    } finally {
      setSavingOperations(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/jobs')} className="flex items-center gap-2">
          <ArrowLeft size={18} /> Back to Jobs
        </Button>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg">
          {error || 'Job not found'}
        </div>
      </div>
    );
  }

  const badge = statusBadge(job.status);
  const BadgeIcon = badge.icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate('/jobs')} className="flex items-center gap-2">
          <ArrowLeft size={18} /> Back to Jobs
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={openOperationsModal} className="flex items-center gap-2">
            <ClipboardList size={16} /> Production Plan
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setJobStatus(job.status);
              setStatusError('');
              setShowStatusModal(true);
            }}
            className="flex items-center gap-2"
          >
            <Edit2 size={16} /> Update Status
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="card p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{job.title || job.job_number}</h1>
              <span className="text-sm font-medium text-slate-400 dark:text-slate-500">{job.job_number}</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-1">{job.description || 'No description'}</p>
          </div>
          <span className={`badge ${badge.className} inline-flex items-center gap-1.5 text-sm px-3 py-1.5`}>
            <BadgeIcon size={14} />
            {badge.label}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <User size={18} className="text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Customer</p>
              <p className="font-medium text-slate-900 dark:text-white">
                {job.customer?.business_name || job.customer?.name || '-'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
              <Package size={18} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Order Quantity</p>
              <p className="font-medium text-slate-900 dark:text-white">
                {job.quantity !== null && job.quantity !== undefined ? job.quantity : '-'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <Calendar size={18} className="text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Job Date</p>
              <p className="font-medium text-slate-900 dark:text-white">{formatDate(job.job_date)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
              <Calendar size={18} className="text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Due Date</p>
              <p className="font-medium text-slate-900 dark:text-white">{formatDate(job.due_date)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <FileText size={18} className="text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Invoice</p>
              <p className="font-medium text-slate-900 dark:text-white">
                {job.invoice ? (
                  <Link to="/invoices" className="text-primary-600 dark:text-primary-400 hover:underline">
                    {job.invoice.invoice_number}
                  </Link>
                ) : 'Not linked'}
              </p>
            </div>
          </div>
        </div>

        {job.specifications && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Specifications</p>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{job.specifications}</p>
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Processed</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{job.totals?.total_processed ?? 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Rejected</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">{job.totals?.total_rejected ?? 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Wastage</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{job.totals?.total_wastage ?? 0}</p>
        </div>
      </motion.div>

      {costing && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <DollarSign size={16} className="text-slate-500" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Job Costing</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
            <div><p className="text-xs text-slate-500">Material Cost</p><p className="font-semibold">PKR {costing.material_cost.toLocaleString()}</p></div>
            <div><p className="text-xs text-slate-500">Outsourced</p><p className="font-semibold">PKR {costing.outsourced_charges.toLocaleString()}</p></div>
            <div><p className="text-xs text-slate-500">Operations</p><p className="font-semibold">PKR {costing.operation_cost.toLocaleString()}</p></div>
            <div><p className="text-xs text-slate-500">Total Cost</p><p className="font-bold text-primary-600">PKR {costing.total_cost.toLocaleString()}</p></div>
            <div>
              <p className="text-xs text-slate-500">Margin</p>
              <p className={`font-bold ${costing.margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {costing.margin != null ? `PKR ${costing.margin.toLocaleString()}` : 'No invoice linked'}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {job.pending_operations && job.pending_operations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="card p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-amber-500" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Pending Operations</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {job.pending_operations.map((op) => (
              <button
                key={op.id}
                onClick={() => openLogModal(op.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Plus size={12} /> {op.name}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
        className="card overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <ClipboardList size={18} className="text-slate-500" />
            <h3 className="font-semibold text-slate-900 dark:text-white">Operations Log</h3>
          </div>
          <Button variant="primary" size="sm" onClick={() => openLogModal()} className="flex items-center gap-2">
            <Plus size={16} /> Log Operation
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="table-header text-left">Operation</th>
                <th className="table-header text-left">Date</th>
                <th className="table-header text-left">Operator</th>
                <th className="table-header text-left">Machine</th>
                <th className="table-header text-left">Die</th>
                <th className="table-header text-right">Processed</th>
                <th className="table-header text-right">Rejected</th>
                <th className="table-header text-right">Wastage</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!job.operations || job.operations.length === 0 ? (
                <tr>
                  <td colSpan="10" className="table-cell text-center text-slate-500 dark:text-slate-400 py-8">
                    No operations logged yet
                  </td>
                </tr>
              ) : (
                job.operations.map((op) => {
                  const opBadge = statusBadge(op.status);
                  const OpBadgeIcon = opBadge.icon;
                  return (
                    <tr
                      key={op.id}
                      className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200"
                    >
                      <td className="table-cell font-medium text-slate-900 dark:text-white">{op.operation_name}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{formatDate(op.operation_date)}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{op.operator_name || '-'}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{op.machine_name || '-'}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{op.die_number || '-'}</td>
                      <td className="table-cell text-right text-slate-900 dark:text-white">{op.quantity_processed}</td>
                      <td className="table-cell text-right text-red-600 dark:text-red-400">{op.rejected_quantity}</td>
                      <td className="table-cell text-right text-amber-600 dark:text-amber-400">{op.wastage_quantity}</td>
                      <td className="table-cell">
                        <span className={`badge ${opBadge.className} inline-flex items-center gap-1`}>
                          <OpBadgeIcon size={12} /> {opBadge.label}
                        </span>
                      </td>
                      <td className="table-cell text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditOpModal(op)}
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                            title="Edit"
                          >
                            <Edit2 size={16} className="text-blue-600 dark:text-blue-400" />
                          </button>
                          <button
                            onClick={() => setDeleteOpTarget(op)}
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                            title="Delete"
                          >
                            <Trash2 size={16} className="text-red-600 dark:text-red-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="card overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-slate-500" />
            <h3 className="font-semibold text-slate-900 dark:text-white">Materials Used</h3>
          </div>
          <Button variant="primary" size="sm" onClick={openConsumptionModal} className="flex items-center gap-2">
            <Plus size={16} /> Log Material Use
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="table-header text-left">Material</th>
                <th className="table-header text-left">Batch</th>
                <th className="table-header text-left">Operation</th>
                <th className="table-header text-left">Date</th>
                <th className="table-header text-right">Used</th>
                <th className="table-header text-right">Returned</th>
                <th className="table-header text-right">Wastage</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {consumption.length === 0 ? (
                <tr>
                  <td colSpan="8" className="table-cell text-center text-slate-500 dark:text-slate-400 py-6">
                    No material usage logged yet
                  </td>
                </tr>
              ) : (
                consumption.map((c) => (
                  <tr key={c.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="table-cell font-medium text-slate-900 dark:text-white">{c.material_name}</td>
                    <td className="table-cell text-slate-600 dark:text-slate-400">{c.purchase_number || '-'}</td>
                    <td className="table-cell text-slate-600 dark:text-slate-400">{c.operation_name || '-'}</td>
                    <td className="table-cell text-slate-600 dark:text-slate-400">{formatDate(c.consumption_date)}</td>
                    <td className="table-cell text-right text-slate-900 dark:text-white">{c.quantity_used} {c.material_unit}</td>
                    <td className="table-cell text-right text-green-600 dark:text-green-400">{c.quantity_returned}</td>
                    <td className="table-cell text-right text-amber-600 dark:text-amber-400">{c.quantity_wastage}</td>
                    <td className="table-cell text-center">
                      <button onClick={() => setDeleteConsumptionTarget(c)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" title="Delete">
                        <Trash2 size={16} className="text-red-600 dark:text-red-400" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.25 }}
        className="card overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Briefcase size={18} className="text-slate-500" />
            <h3 className="font-semibold text-slate-900 dark:text-white">Outsourced Work</h3>
          </div>
          <Button variant="primary" size="sm" onClick={openOutsourcedModal} className="flex items-center gap-2">
            <Plus size={16} /> Log Outsourced Work
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="table-header text-left">Transaction</th>
                <th className="table-header text-left">Partner</th>
                <th className="table-header text-left">Ownership</th>
                <th className="table-header text-left">Sent / Returned</th>
                <th className="table-header text-right">Payable</th>
                <th className="table-header text-right">Paid</th>
                <th className="table-header text-right">Balance</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {outsourced.length === 0 ? (
                <tr>
                  <td colSpan="9" className="table-cell text-center text-slate-500 dark:text-slate-400 py-6">
                    No outsourced work logged yet
                  </td>
                </tr>
              ) : (
                outsourced.map((o) => {
                  const amountPayable = o.amount_payable ?? Number(o.processing_charges || 0);
                  const amountPaid = o.amount_paid ?? 0;
                  const balanceDue = o.balance_due ?? Math.max(0, amountPayable - amountPaid);
                  return (
                    <tr key={o.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <td className="table-cell font-medium text-slate-900 dark:text-white">{o.transaction_number}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{o.partner_name}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400 capitalize">{o.material_ownership?.replace('_', ' ')}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{o.sheets_sent} / {o.sheets_returned}</td>
                      <td className="table-cell text-right text-slate-900 dark:text-white">PKR {amountPayable.toLocaleString()}</td>
                      <td className="table-cell text-right text-green-600 dark:text-green-400">PKR {amountPaid.toLocaleString()}</td>
                      <td className={`table-cell text-right font-medium ${balanceDue > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                        PKR {balanceDue.toLocaleString()}
                      </td>
                      <td className="table-cell">
                        <span className="badge badge-blue capitalize">{o.status}</span>
                      </td>
                      <td className="table-cell text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openPaymentModal(o)}
                            disabled={balanceDue <= 0}
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
                            title={balanceDue <= 0 ? 'Fully paid' : 'Record Payment'}
                          >
                            <DollarSign size={16} className="text-green-600 dark:text-green-400" />
                          </button>
                          <button onClick={() => setPaymentHistoryTarget(o)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" title="Payment History">
                            <ClipboardList size={16} className="text-slate-600 dark:text-slate-400" />
                          </button>
                          <button onClick={() => setDeleteOutsourcedTarget(o)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" title="Delete">
                            <Trash2 size={16} className="text-red-600 dark:text-red-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Log / Edit Operation Modal */}
      <Modal
        isOpen={showLogModal}
        onClose={() => setShowLogModal(false)}
        title={editingOp ? 'Edit Operation' : 'Log Operation'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Operation <span className="text-red-500">*</span>
            </label>
            <select
              value={opForm.operation_id}
              onChange={(e) => setOpForm({ ...opForm, operation_id: e.target.value })}
              disabled={!!editingOp}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white disabled:opacity-60"
            >
              <option value="">Select operation</option>
              {operations.map((op) => (
                <option key={op.id} value={op.id}>{op.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Operator</label>
              <select
                value={opForm.operator_id}
                onChange={(e) => setOpForm({ ...opForm, operator_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">Unassigned</option>
                {operators.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Machine</label>
              <select
                value={opForm.machine_id}
                onChange={(e) => setOpForm({ ...opForm, machine_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">Unassigned</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Die</label>
              <select
                value={opForm.die_id}
                onChange={(e) => setOpForm({ ...opForm, die_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {dies.map((d) => (
                  <option key={d.id} value={d.id}>{d.die_number}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
              <Input
                type="date"
                value={opForm.operation_date}
                onChange={(e) => setOpForm({ ...opForm, operation_date: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Processed Qty</label>
              <Input
                type="number"
                min="0"
                value={opForm.quantity_processed}
                onChange={(e) => setOpForm({ ...opForm, quantity_processed: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Rejected Qty</label>
              <Input
                type="number"
                min="0"
                value={opForm.rejected_quantity}
                onChange={(e) => setOpForm({ ...opForm, rejected_quantity: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Wastage Qty</label>
              <Input
                type="number"
                min="0"
                value={opForm.wastage_quantity}
                onChange={(e) => setOpForm({ ...opForm, wastage_quantity: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
            <select
              value={opForm.status}
              onChange={(e) => setOpForm({ ...opForm, status: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {OP_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <textarea
              value={opForm.notes}
              onChange={(e) => setOpForm({ ...opForm, notes: e.target.value })}
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {opFormError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {opFormError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowLogModal(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveOperation} disabled={saving} className="w-full sm:w-auto">
              <Save size={16} className="mr-2" />
              {saving ? 'Saving...' : editingOp ? 'Update' : 'Log Operation'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Update Job Status Modal */}
      <Modal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        title="Update Job Status"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2">
            {STATUS_OPTIONS.map((s) => {
              const b = statusBadge(s);
              const Icon = b.icon;
              const doneBlocked = s === 'done' && job.status !== 'done' &&
                (!job.required_operation_ids || job.required_operation_ids.length === 0 || (job.pending_operations && job.pending_operations.length > 0));
              return (
                <button
                  key={s}
                  type="button"
                  disabled={doneBlocked}
                  title={doneBlocked ? 'Assign required operations and complete them all before marking this job Done' : undefined}
                  onClick={() => setJobStatus(s)}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all duration-200 text-left ${
                    doneBlocked ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-700' :
                    jobStatus === s
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <Icon size={18} />
                  <span className="font-medium capitalize">{s.replace('_', ' ')}</span>
                </button>
              );
            })}
          </div>
          {statusError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {statusError}
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowStatusModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleUpdateJobStatus} disabled={savingStatus} className="flex-1">
              {savingStatus ? 'Saving...' : 'Update Status'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Production Plan Modal (item 36) */}
      <Modal
        isOpen={showOperationsModal}
        onClose={() => setShowOperationsModal(false)}
        title="Production Plan"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Select only the operations this job actually needs, in the sequence shown below. They'll show as Pending until work is logged and started. The job can only be marked Done once all of these are logged complete.
          </p>
          <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-700">
            {operations.length === 0 ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">No operations configured yet</span>
            ) : (
              operations.map((op) => (
                <label
                  key={op.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                    requiredOpIds.includes(op.id)
                      ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={requiredOpIds.includes(op.id)}
                    onChange={() => toggleRequiredOp(op.id)}
                  />
                  {op.name}
                </label>
              ))
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowOperationsModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveOperationsList} disabled={savingOperations} className="flex-1">
              {savingOperations ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Log Material Use Modal */}
      <Modal
        isOpen={showConsumptionModal}
        onClose={() => setShowConsumptionModal(false)}
        title="Log Material Use"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Material <span className="text-red-500">*</span>
            </label>
            <select
              value={consumptionForm.material_id}
              onChange={(e) => setConsumptionForm({ ...consumptionForm, material_id: e.target.value, purchase_id: '' })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">Select material</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.material_code}) — {m.current_stock} {m.unit} in stock</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Purchase Batch (optional)</label>
            <select
              value={consumptionForm.purchase_id}
              onChange={(e) => setConsumptionForm({ ...consumptionForm, purchase_id: e.target.value })}
              disabled={!consumptionForm.material_id}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white disabled:opacity-60"
            >
              <option value="">General stock (no specific batch)</option>
              {purchaseBatches.map((p) => (
                <option key={p.id} value={p.id}>{p.purchase_number} — {p.remaining_quantity} remaining</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Operation (optional)</label>
            <select
              value={consumptionForm.operation_id}
              onChange={(e) => setConsumptionForm({ ...consumptionForm, operation_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">Not linked to a specific operation</option>
              {(job?.required_operations || []).map((op) => (
                <option key={op.id} value={op.id}>{op.name}</option>
              ))}
            </select>
            {(!job?.required_operations || job.required_operations.length === 0) && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                No operations are assigned to this job yet - logging material use doesn't require one.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Used Qty <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min="0"
                value={consumptionForm.quantity_used}
                onChange={(e) => setConsumptionForm({ ...consumptionForm, quantity_used: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Returned Qty</label>
              <Input
                type="number"
                min="0"
                value={consumptionForm.quantity_returned}
                onChange={(e) => setConsumptionForm({ ...consumptionForm, quantity_returned: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Wastage Qty</label>
              <Input
                type="number"
                min="0"
                value={consumptionForm.quantity_wastage}
                onChange={(e) => setConsumptionForm({ ...consumptionForm, quantity_wastage: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
            <Input
              type="date"
              value={consumptionForm.consumption_date}
              onChange={(e) => setConsumptionForm({ ...consumptionForm, consumption_date: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <textarea
              value={consumptionForm.notes}
              onChange={(e) => setConsumptionForm({ ...consumptionForm, notes: e.target.value })}
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {consumptionError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {consumptionError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowConsumptionModal(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveConsumption} disabled={savingConsumption} className="w-full sm:w-auto">
              <Save size={16} className="mr-2" />
              {savingConsumption ? 'Saving...' : 'Log Material Use'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Log Outsourced Work Modal */}
      <Modal
        isOpen={showOutsourcedModal}
        onClose={() => setShowOutsourcedModal(false)}
        title="Log Outsourced Work"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Partner <span className="text-red-500">*</span>
            </label>
            <select
              value={outsourcedForm.partner_id}
              onChange={(e) => setOutsourcedForm({ ...outsourcedForm, partner_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">Select partner</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Material Ownership</label>
              <select
                value={outsourcedForm.material_ownership}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, material_ownership: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="our_stock">Our Stock</option>
                <option value="partner_stock">Partner's Stock</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Material (optional)</label>
              <select
                value={outsourcedForm.material_id}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, material_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Work / Material Description <span className="text-red-500">*</span>
              </label>
              <Input
                value={outsourcedForm.paper_type}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, paper_type: e.target.value })}
                placeholder="e.g., Art Card - lamination"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">GSM</label>
              <Input
                value={outsourcedForm.gsm}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, gsm: e.target.value })}
                placeholder="e.g., 300"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter a quantity supplied, or sheets sent/returned <span className="text-red-500">*</span>
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Qty Supplied</label>
              <Input
                type="number"
                min="0"
                value={outsourcedForm.quantity_supplied}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, quantity_supplied: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Sheets Sent</label>
              <Input
                type="number"
                min="0"
                value={outsourcedForm.sheets_sent}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, sheets_sent: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Sheets Returned</label>
              <Input
                type="number"
                min="0"
                value={outsourcedForm.sheets_returned}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, sheets_returned: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Processing Charges (PKR) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min="0"
                value={outsourcedForm.processing_charges}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, processing_charges: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={outsourcedForm.status}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="sent">Sent</option>
                <option value="received">Received</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date Sent</label>
              <Input
                type="date"
                value={outsourcedForm.date_sent}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, date_sent: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date Received</label>
              <Input
                type="date"
                value={outsourcedForm.date_received}
                onChange={(e) => setOutsourcedForm({ ...outsourcedForm, date_received: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <textarea
              value={outsourcedForm.notes}
              onChange={(e) => setOutsourcedForm({ ...outsourcedForm, notes: e.target.value })}
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {outsourcedError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {outsourcedError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowOutsourcedModal(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveOutsourced} disabled={savingOutsourced} className="w-full sm:w-auto">
              <Save size={16} className="mr-2" />
              {savingOutsourced ? 'Saving...' : 'Log Outsourced Work'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Consumption Confirm */}
      <Modal
        isOpen={!!deleteConsumptionTarget}
        onClose={() => setDeleteConsumptionTarget(null)}
        title="Delete Material Usage"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Remove this usage entry for <strong>{deleteConsumptionTarget?.material_name}</strong>? Stock will be restored. This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setDeleteConsumptionTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDeleteConsumption}>Delete</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Outsourced Confirm */}
      <Modal
        isOpen={!!deleteOutsourcedTarget}
        onClose={() => setDeleteOutsourcedTarget(null)}
        title="Delete Outsourced Transaction"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Remove <strong>{deleteOutsourcedTarget?.transaction_number}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setDeleteOutsourcedTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDeleteOutsourced}>Delete</Button>
          </div>
        </div>
      </Modal>

      {/* Record Vendor Payment Modal (item 32) */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Record Payment"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Settling <strong>{paymentTarget?.transaction_number}</strong> with <strong>{paymentTarget?.partner_name}</strong>.
            Payable PKR {Number(paymentTarget?.amount_payable ?? paymentTarget?.processing_charges ?? 0).toLocaleString()},
            already paid PKR {Number(paymentTarget?.amount_paid ?? 0).toLocaleString()}.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Amount (PKR) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min="0"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Date</label>
              <Input
                type="date"
                value={paymentForm.payment_date}
                onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
              <select
                value={paymentForm.payment_method}
                onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="cash">Cash</option>
                <option value="check">Check</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="credit_card">Credit Card</option>
                <option value="online">Online</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Reference Number</label>
              <Input
                value={paymentForm.reference_number}
                onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })}
                placeholder="optional"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <textarea
              value={paymentForm.notes}
              onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          {paymentError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {paymentError}
            </div>
          )}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowPaymentModal(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSavePayment} disabled={savingPayment} className="w-full sm:w-auto">
              <Save size={16} className="mr-2" />
              {savingPayment ? 'Saving...' : 'Record Payment'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Payment History Modal (item 32) */}
      <Modal
        isOpen={!!paymentHistoryTarget}
        onClose={() => setPaymentHistoryTarget(null)}
        title={`Payment History - ${paymentHistoryTarget?.transaction_number || ''}`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>Payable: PKR {Number(paymentHistoryTarget?.amount_payable ?? paymentHistoryTarget?.processing_charges ?? 0).toLocaleString()}</span>
            <span>Paid: PKR {Number(paymentHistoryTarget?.amount_paid ?? 0).toLocaleString()}</span>
            <span>Balance: PKR {Number(paymentHistoryTarget?.balance_due ?? 0).toLocaleString()}</span>
          </div>
          {(!paymentHistoryTarget?.payments || paymentHistoryTarget.payments.length === 0) ? (
            <p className="text-center text-slate-500 dark:text-slate-400 py-6">No payments recorded yet</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-700">
              {paymentHistoryTarget.payments.map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{p.payment_number}</p>
                    <p className="text-slate-500 dark:text-slate-400 capitalize">{p.payment_method?.replace('_', ' ')} &middot; {formatDate(p.payment_date)}</p>
                  </div>
                  <p className="font-semibold text-green-600 dark:text-green-400">PKR {Number(p.amount || 0).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end pt-2">
            <Button variant="secondary" onClick={() => setPaymentHistoryTarget(null)}>Close</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Operation Confirm */}
      <Modal
        isOpen={!!deleteOpTarget}
        onClose={() => setDeleteOpTarget(null)}
        title="Delete Operation"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Remove <strong>{deleteOpTarget?.operation_name}</strong> from this job's operation log? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setDeleteOpTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteOperation}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default JobDetail;
