import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, MoreVertical, CheckCircle, Clock, Receipt, Calendar, CreditCard, Building, FileText, DollarSign } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { Dropdown, DropdownItem } from '../components/ui/Dropdown';
import PaymentModal from '../components/PaymentModal';
import { paymentService } from '../services/paymentService';
import { invoiceService } from '../services/invoiceService';
import { customerService } from '../services/customerService';

const Payments = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    invoice_id: '',
    customer_id: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    reference_number: '',
    notes: ''
  });

  const invoicesById = useMemo(() => {
    const map = new Map();
    (invoices || []).forEach((inv) => {
      if (inv?.id) map.set(inv.id, inv);
    });
    return map;
  }, [invoices]);

  const customersById = useMemo(() => {
    const map = new Map();
    (customers || []).forEach((c) => {
      if (c?.id) map.set(c.id, c);
    });
    return map;
  }, [customers]);

  useEffect(() => {
    fetchAll();
  }, []);

  // Refetch payments and statistics when date range changes
  useEffect(() => {
    fetchPayments();
    fetchStatistics();
  }, [dateRange.startDate, dateRange.endDate]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      setMessage('');
      
      // Build query parameters
      const params = new URLSearchParams();
      if (dateRange.startDate) {
        params.append('startDate', dateRange.startDate);
      }
      if (dateRange.endDate) {
        params.append('endDate', dateRange.endDate);
      }
      
      const url = params.toString() ? `?${params.toString()}` : '';
      const paymentsRes = await paymentService.getAll({ limit: 200, offset: 0 }, url);
      
      const sortedPayments = [...(paymentsRes.data || [])];
      sortedPayments.sort((a, b) => {
        const aDate = new Date(a?.paymentDate || a?.payment_date || 0).getTime();
        const bDate = new Date(b?.paymentDate || b?.payment_date || 0).getTime();
        if (bDate !== aDate) return bDate - aDate;

        const aId = typeof a?.id === 'number' ? a.id : 0;
        const bId = typeof b?.id === 'number' ? b.id : 0;
        return bId - aId;
      });

      setPayments(sortedPayments);
    } catch (error) {
      setMessageType('error');
      setMessage(error?.response?.data?.message || error.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const options = {};
      if (dateRange.startDate) {
        options.startDate = dateRange.startDate;
      }
      if (dateRange.endDate) {
        options.endDate = dateRange.endDate;
      }
      
      const statsRes = await paymentService.getStatistics(options);
      setStatistics(statsRes.data);
    } catch (error) {
      console.error('Failed to fetch payment statistics:', error);
      // Don't set error message for stats failure to avoid disrupting main functionality
    }
  };

  const fetchAll = async () => {
    try {
      setLoading(true);
      setMessage('');

      const [paymentsRes, invoicesRes, customersRes, statsRes] = await Promise.all([
        paymentService.getAll({ limit: 200, offset: 0 }),
        invoiceService.getAll({ limit: 500, offset: 0 }),
        customerService.getAll({ limit: 500, offset: 0 }),
        paymentService.getStatistics()
      ]);

      const sortedPayments = [...(paymentsRes.data || [])];
      sortedPayments.sort((a, b) => {
        const aDate = new Date(a?.paymentDate || a?.payment_date || 0).getTime();
        const bDate = new Date(b?.paymentDate || b?.payment_date || 0).getTime();
        if (bDate !== aDate) return bDate - aDate;

        const aId = typeof a?.id === 'number' ? a.id : 0;
        const bId = typeof b?.id === 'number' ? b.id : 0;
        return bId - aId;
      });

      setPayments(sortedPayments);
      setInvoices(invoicesRes.data || []);
      setCustomers(customersRes.data || []);
      setStatistics(statsRes.data);
    } catch (error) {
      setMessageType('error');
      setMessage(error?.response?.data?.message || error.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const getInvoiceDue = (invoice) => {
    const total = Number(invoice?.grand_total || 0);
    const paid = Number(invoice?.amount_paid || 0);
    return Math.max(total - paid, 0);
  };

  const selectableInvoices = useMemo(() => {
    return (invoices || []).filter((inv) => {
      const status = inv?.status;
      if (status === 'paid' || status === 'Paid') return false;
      return getInvoiceDue(inv) > 0;
    });
  }, [invoices]);

  const pendingInvoicesSummary = useMemo(() => {
    return (invoices || []).reduce(
      (acc, inv) => {
        const status = String(inv?.status || '').toLowerCase();
        if (status === 'paid') return acc;

        const due = getInvoiceDue(inv);
        if (due <= 0) return acc;

        return {
          count: acc.count + 1,
          amount: acc.amount + due
        };
      },
      { count: 0, amount: 0 }
    );
  }, [invoices]);

  const filteredPayments = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return payments;

    return (payments || []).filter((p) => {
      const invoice = invoicesById.get(p.invoiceId);
      const customer = customersById.get(p.customerId);
      const invoiceNumber = invoice?.invoice_number || '';
      const customerName = customer?.business_name || customer?.name || '';

      return (
        (p.paymentNumber || '').toLowerCase().includes(term) ||
        invoiceNumber.toLowerCase().includes(term) ||
        customerName.toLowerCase().includes(term)
      );
    });
  }, [searchTerm, payments, invoicesById, customersById]);

  const getMethodLabel = (method) => {
    const labels = {
      bank_transfer: 'Bank Transfer',
      check: 'Check',
      credit_card: 'Credit Card',
      online: 'Online',
      cash: 'Cash'
    };
    return labels[method] || method;
  };

  const getStatusColor = (status) => {
    return status === 'completed' ? 'badge-success' : 'badge-warning';
  };

  const formatPKR = (amount) => {
    return `PKR ${Number(amount || 0).toLocaleString()}`;
  };

  const totalPaymentsAmount = useMemo(() => {
    return (filteredPayments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }, [filteredPayments]);

  const completedCount = useMemo(() => {
    return (filteredPayments || []).filter((p) => p.status === 'completed').length;
  }, [filteredPayments]);

  const pendingCount = useMemo(() => {
    return (filteredPayments || []).filter((p) => p.status !== 'completed').length;
  }, [filteredPayments]);

  const resetForm = () => {
    setFormData({
      invoice_id: '',
      customer_id: '',
      amount: '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      reference_number: '',
      notes: ''
    });
  };

  const handleInvoiceChange = (invoiceIdValue) => {
    const invoiceId = invoiceIdValue ? parseInt(invoiceIdValue, 10) : '';
    const invoice = invoiceId ? invoicesById.get(invoiceId) : null;
    const customerId = invoice?.customer_id || '';
    const due = invoice ? getInvoiceDue(invoice) : '';

    setFormData((prev) => ({
      ...prev,
      invoice_id: invoiceIdValue,
      customer_id: customerId ? String(customerId) : '',
      amount: due ? String(due) : prev.amount
    }));
  };

  const handlePaymentSuccess = () => {
    fetchAll();
    fetchStatistics();
  };

  const handleReconcile = async (payment) => {
    try {
      setMessage('');
      setIsSubmitting(true);
      await paymentService.reconcile(payment.id);
      setMessageType('success');
      setMessage('Payment reconciled');
      await fetchAll();
    } catch (error) {
      setMessageType('error');
      setMessage(error?.response?.data?.message || error.message || 'Failed to reconcile payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (payment) => {
    if (!confirm('Delete this payment?')) return;

    try {
      setMessage('');
      setIsSubmitting(true);
      await paymentService.delete(payment.id);
      setMessageType('success');
      setMessage('Payment deleted');
      await fetchAll();
    } catch (error) {
      setMessageType('error');
      setMessage(error?.response?.data?.message || error.message || 'Failed to delete payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Payments & Ledger</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">Record and reconcile customer payments</p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="flex items-center gap-2"
          onClick={() => setShowAddModal(true)}
          disabled={loading || isSubmitting}
        >
          <Plus size={20} />
          Record Payment
        </Button>
      </motion.div>

      {message && (
        <div
          className={`p-4 rounded-lg border ${
            messageType === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : messageType === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          {message}
        </div>
      )}

      {/* Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {/* Total Payments Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.0 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <DollarSign size={20} className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Payments</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {formatPKR(statistics?.totalPayments?.amount || 0)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {statistics?.totalPayments?.count || 0} transactions
                </p>
              </div>
            </div>
            <div className="w-1 h-8 bg-blue-600 rounded-full" />
          </div>
        </motion.div>

        {/* Completed Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <CheckCircle size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Completed</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {formatPKR(statistics?.completed?.amount || 0)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {statistics?.completed?.count || 0} payments
                </p>
              </div>
            </div>
            <div className="w-1 h-8 bg-green-600 rounded-full" />
          </div>
        </motion.div>

        {/* Pending Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900 rounded-lg">
                <Clock size={20} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Pending</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {formatPKR(pendingInvoicesSummary.amount)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {pendingInvoicesSummary.count} invoices pending
                </p>
              </div>
            </div>
            <div className="w-1 h-8 bg-amber-600 rounded-full" />
          </div>
        </motion.div>
      </motion.div>

      {/* Date Range Filter with Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Start Date
          </label>
          <Input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
            placeholder="Select start date"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            End Date
          </label>
          <Input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
            placeholder="Select end date"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Search
          </label>
          <Input
            placeholder="Search payments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-end">
          <Button
            variant="secondary"
            onClick={() => {
              setDateRange({ startDate: '', endDate: '' });
              setSearchTerm('');
              fetchStatistics();
            }}
            className="w-full"
          >
            Clear Filters
          </Button>
        </div>
      </motion.div>

      {/* Payments Table */}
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
                <th className="table-header text-left">Payment</th>
                <th className="table-header text-left">Invoice</th>
                <th className="table-header text-left">Customer</th>
                <th className="table-header text-right">Amount</th>
                <th className="table-header text-left">Method</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Reconciled</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="table-cell text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
                      <span className="ml-2 text-slate-600 dark:text-slate-400">Loading payments...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="table-cell text-center py-8">
                    <p className="text-slate-600 dark:text-slate-400">No payments found</p>
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment, idx) => {
                  const invoice = invoicesById.get(payment.invoiceId);
                  const customer = customersById.get(payment.customerId);
                  const invoiceNumber = invoice?.invoice_number || '-';
                  const customerName = customer?.business_name || customer?.name || '-';

                  return (
                    <motion.tr
                      key={payment.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200"
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <Receipt size={16} className="text-slate-500" />
                          <p className="font-medium text-slate-900 dark:text-white">{payment.paymentNumber}</p>
                        </div>
                      </td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{invoiceNumber}</td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">{customerName}</td>
                      <td className="table-cell text-right font-medium text-slate-900 dark:text-white">
                        {formatPKR(payment.amount)}
                      </td>
                      <td className="table-cell text-slate-600 dark:text-slate-400">
                        {getMethodLabel(payment.paymentMethod)}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${getStatusColor(payment.status)}`}>{payment.status}</span>
                      </td>
                      <td className="table-cell text-center">
                        {payment.reconciled ? (
                          <CheckCircle size={18} className="text-green-600 dark:text-green-400 mx-auto" />
                        ) : (
                          <Clock size={18} className="text-amber-600 dark:text-amber-400 mx-auto" />
                        )}
                      </td>
                      <td className="table-cell text-center">
                        <Dropdown
                          trigger={
                            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200" disabled={isSubmitting}>
                              <MoreVertical size={18} className="text-slate-600 dark:text-slate-400" />
                            </button>
                          }
                        >
                          <DropdownItem
                            onClick={() => handleReconcile(payment)}
                            disabled={isSubmitting || payment.reconciled || payment.status !== 'completed'}
                          >
                            Reconcile
                          </DropdownItem>
                          <DropdownItem onClick={() => handleDelete(payment)} disabled={isSubmitting}>
                            Delete
                          </DropdownItem>
                        </Dropdown>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      <PaymentModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
        }}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
};

export default Payments;
