import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Search, Factory, Clock, CheckCircle, PauseCircle, XCircle, Loader2, ChevronRight, X, Archive } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { jobService } from '../services/jobService';
import { customerService } from '../services/customerService';
import { operationService } from '../services/productionService';

// Item 31: "" (Active Jobs, the default) deliberately excludes Invoiced jobs
// on the backend (see job.repository.js search()) - pick "Invoiced/Closed"
// here to see jobs that have already been billed and archived.
const STATUS_OPTIONS = [
  { value: '', label: 'Active Jobs' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'invoiced', label: 'Invoiced / Closed' }
];

const getStatusBadge = (status) => {
  const map = {
    pending: { label: 'Pending', icon: Clock, className: 'badge-warning' },
    in_progress: { label: 'In Progress', icon: Loader2, className: 'badge-blue' },
    done: { label: 'Done', icon: CheckCircle, className: 'badge-success' },
    on_hold: { label: 'On Hold', icon: PauseCircle, className: 'badge-warning' },
    cancelled: { label: 'Cancelled', icon: XCircle, className: 'badge-danger' },
    invoiced: { label: 'Invoiced / Closed', icon: Archive, className: 'badge-blue' }
  };
  return map[status] || map.pending;
};

const CustomerPicker = ({ value, onChange }) => {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open]);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        setLoading(true);
        const data = await customerService.getAll({ limit: 20, offset: 0, search: term });
        setResults(data.data || []);
      } catch (error) {
        console.error('Failed to search customers:', error);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timeoutId);
  }, [term, open]);

  const displayName = (c) => (c.customer_type === 'business' ? (c.business_name || c.name) : c.name);

  return (
    <div ref={wrapperRef} className="relative">
      <Input
        placeholder="Search customer by name..."
        value={value ? displayName(value) : term}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
          if (value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
      />
      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {loading ? (
            <div className="p-3 text-sm text-slate-500 dark:text-slate-400">Searching...</div>
          ) : results.length === 0 ? (
            <div className="p-3 text-sm text-slate-500 dark:text-slate-400">No customers found</div>
          ) : (
            results.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onChange(c);
                  setTerm('');
                  setOpen(false);
                }}
                className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="font-medium text-slate-900 dark:text-white">{displayName(c)}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{c.mobile}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const Jobs = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    customer: null,
    title: '',
    description: '',
    quantity: '',
    specifications: '',
    job_date: new Date().toISOString().split('T')[0],
    due_date: '',
    notes: '',
    operation_ids: []
  });
  const [formError, setFormError] = useState('');
  const [operations, setOperations] = useState([]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchJobs();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    const loadOperations = async () => {
      try {
        const res = await operationService.getActive();
        setOperations(res.data || []);
      } catch (err) {
        console.error('Failed to load operations:', err);
      }
    };
    loadOperations();
  }, []);

  // Arriving from Customers (Create Job / just-created customer) - pre-fill
  // the customer and open the New Job form directly.
  useEffect(() => {
    const payload = location?.state?.createJobForCustomer;
    if (payload) {
      setFormData((prev) => ({ ...prev, customer: payload }));
      setShowAddModal(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.state]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await jobService.getAll({ limit: 200, offset: 0, status: statusFilter, term: searchTerm });
      setJobs(data.data || []);
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
      setError('Failed to load jobs');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      customer: null,
      title: '',
      description: '',
      quantity: '',
      specifications: '',
      job_date: new Date().toISOString().split('T')[0],
      due_date: '',
      notes: '',
      operation_ids: []
    });
    setFormError('');
  };

  const toggleOperation = (opId) => {
    setFormData((prev) => ({
      ...prev,
      operation_ids: prev.operation_ids.includes(opId)
        ? prev.operation_ids.filter((id) => id !== opId)
        : [...prev.operation_ids, opId]
    }));
  };

  const handleCreateJob = async () => {
    try {
      if (!formData.customer) {
        setFormError('Please select a customer');
        return;
      }
      if (!formData.title.trim()) {
        setFormError('Please enter a job title');
        return;
      }
      setCreating(true);
      setFormError('');
      await jobService.create({
        customer_id: formData.customer.id,
        title: formData.title.trim(),
        description: formData.description || undefined,
        quantity: formData.quantity !== '' ? Number(formData.quantity) : undefined,
        specifications: formData.specifications || undefined,
        job_date: formData.job_date,
        due_date: formData.due_date || null,
        notes: formData.notes || undefined,
        operation_ids: formData.operation_ids
      });
      setShowAddModal(false);
      resetForm();
      fetchJobs();
    } catch (err) {
      console.error('Failed to create job:', err);
      setFormError(err?.response?.data?.message || 'Failed to create job');
    } finally {
      setCreating(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Jobs</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">Track production jobs from start to finish</p>
        </div>
        <Button
          variant="primary"
          size="md"
          className="flex items-center gap-2"
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
        >
          <Plus size={20} />
          New Job
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        <div className="md:col-span-2">
          <Input
            placeholder="Search by job number, customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            icon={<Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />}
            className="pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </motion.div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="card overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="table-header text-left">Job #</th>
                <th className="table-header text-left">Job Title</th>
                <th className="table-header text-left">Customer</th>
                <th className="table-header text-left">Job Date</th>
                <th className="table-header text-left">Due Date</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Open</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="table-cell text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
                      <span className="ml-2 text-slate-600 dark:text-slate-400">Loading jobs...</span>
                    </div>
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="table-cell text-center text-slate-500 dark:text-slate-400 py-8">
                    No jobs found
                  </td>
                </tr>
              ) : (
                jobs.map((job, idx) => {
                  const badge = getStatusBadge(job.status);
                  const BadgeIcon = badge.icon;
                  return (
                    <motion.tr
                      key={job.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(idx * 0.02, 0.2) }}
                      className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200 cursor-pointer"
                      onClick={() => navigate(`/jobs/${job.id}`)}
                    >
                      <td className="table-cell font-medium text-slate-900 dark:text-white">{job.job_number}</td>
                      <td className="table-cell text-slate-900 dark:text-white max-w-xs truncate">
                        {job.title || job.description || '-'}
                      </td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">
                        {job.customer_name || job.business_name || `Customer #${job.customer_id}`}
                      </td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{formatDate(job.job_date)}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{formatDate(job.due_date)}</td>
                      <td className="table-cell">
                        <span className={`badge ${badge.className} inline-flex items-center gap-1`}>
                          <BadgeIcon size={12} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="table-cell text-center">
                        <ChevronRight size={18} className="inline text-slate-400" />
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="New Job"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Customer <span className="text-red-500">*</span>
            </label>
            <CustomerPicker
              value={formData.customer}
              onChange={(customer) => setFormData({ ...formData, customer })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Job Title <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Brochure Printing - ABC Corp"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g., A5, gloss lamination"
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Specifications</label>
              <textarea
                value={formData.specifications}
                onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                placeholder="e.g., 300gsm art card, CMYK, UV coating"
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Order Quantity</label>
              <Input
                type="number"
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="e.g., 5000"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Job Date</label>
              <Input
                type="date"
                value={formData.job_date}
                onChange={(e) => setFormData({ ...formData, job_date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
              <Input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Production Plan
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Select only the operations this job actually needs, in the sequence shown below. They'll show as Pending on the job page until work is logged and started. The job can only be marked Done once all of these are logged complete.
            </p>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              {operations.length === 0 ? (
                <span className="text-xs text-slate-500 dark:text-slate-400">No operations configured yet</span>
              ) : (
                operations.map((op) => (
                  <label
                    key={op.id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                      formData.operation_ids.includes(op.id)
                        ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={formData.operation_ids.includes(op.id)}
                      onChange={() => toggleOperation(op.id)}
                    />
                    {op.name}
                  </label>
                ))
              )}
            </div>
          </div>

          {formError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {formError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowAddModal(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleCreateJob} disabled={creating} className="w-full sm:w-auto">
              <Plus size={16} className="mr-2" />
              {creating ? 'Creating...' : 'Create Job'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Jobs;
