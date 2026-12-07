import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Plus, Edit2, Trash2, CheckCircle, Clock, PauseCircle, XCircle,
  Loader2, FileText, User, Calendar, ClipboardList, AlertTriangle, Save
} from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { jobService } from '../services/jobService';
import { operationService, operatorService, machineService, dieService } from '../services/productionService';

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
    cancelled: { label: 'Cancelled', icon: XCircle, className: 'badge-danger' }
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

  const [deleteOpTarget, setDeleteOpTarget] = useState(null);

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
        const [opsRes, operatorsRes, machinesRes, diesRes] = await Promise.all([
          operationService.getActive(),
          operatorService.getActive(),
          machineService.getActive(),
          dieService.getActive()
        ]);
        setOperations(opsRes.data || []);
        setOperators(operatorsRes.data || []);
        setMachines(machinesRes.data || []);
        setDies(diesRes.data || []);
      } catch (err) {
        console.error('Failed to load production master data:', err);
      }
    };
    loadMasterData();
  }, []);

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

  const handleUpdateJobStatus = async () => {
    try {
      setSavingStatus(true);
      await jobService.update(job.id, { status: jobStatus });
      setShowStatusModal(false);
      fetchJob();
    } catch (err) {
      console.error('Failed to update job status:', err);
    } finally {
      setSavingStatus(false);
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
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setJobStatus(job.status);
            setShowStatusModal(true);
          }}
          className="flex items-center gap-2"
        >
          <Edit2 size={16} /> Update Status
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="card p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{job.job_number}</h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">{job.description || 'No description'}</p>
          </div>
          <span className={`badge ${badge.className} inline-flex items-center gap-1.5 text-sm px-3 py-1.5`}>
            <BadgeIcon size={14} />
            {badge.label}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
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
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setJobStatus(s)}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all duration-200 text-left ${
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
