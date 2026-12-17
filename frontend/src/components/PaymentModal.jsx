import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, X, AlertCircle, TrendingUp, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import Button from './ui/Button';
import { paymentService } from '../services/paymentService';
import { customerService } from '../services/customerService';
import { invoiceService } from '../services/invoiceService';

const PaymentModal = ({ 
  isOpen, 
  onClose, 
  customerId: initialCustomerId, 
  onPaymentSuccess
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [showInvoiceBreakdown, setShowInvoiceBreakdown] = useState(false);
  const [formData, setFormData] = useState({
    customer_id: initialCustomerId || '',
    invoice_id: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    reference_number: '',
    notes: ''
  });

  // Fetch customers when modal opens
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          const customersRes = await customerService.getAll({ limit: 500, offset: 0 });
          setCustomers(customersRes.data || []);
        } catch (error) {
          console.error('Failed to fetch customers:', error);
        }
      };
      fetchData();
    }
  }, [isOpen]);

  // Fetch invoices for selected customer
  useEffect(() => {
    const customerId = formData.customer_id;
    if (!customerId) {
      setInvoices([]);
      return;
    }
    const fetchInvoices = async () => {
      try {
        setLoadingInvoices(true);
        const res = await invoiceService.getAll({ limit: 500, offset: 0 });
        const allInvoices = res.data || [];
        const custId = parseInt(customerId, 10);
        const customerInvoices = allInvoices.filter(inv => 
          inv.customer_id === custId && 
          inv.payment_status !== 'paid' &&
          Number(inv.amount_due || 0) > 0
        );
        // Sort oldest first (waterfall order)
        customerInvoices.sort((a, b) => new Date(a.due_date || a.invoice_date) - new Date(b.due_date || b.invoice_date));
        setInvoices(customerInvoices);
      } catch (error) {
        console.error('Failed to fetch invoices:', error);
      } finally {
        setLoadingInvoices(false);
      }
    };
    fetchInvoices();
  }, [formData.customer_id]);

  const selectedCustomer = useMemo(() => 
    customers.find(c => c.id === parseInt(formData.customer_id, 10)),
    [customers, formData.customer_id]
  );

  // Compute balance from fetched invoices, but always agree with the
  // backend's net_due (which also folds in manual ledger debits/credits -
  // see customer.repository.js) so this never shows a balance that
  // contradicts the "pending invoices" list it's displayed next to.
  const customerBalance = useMemo(() => {
    const invoiceDueTotal = invoices.reduce((sum, inv) => sum + Number(inv.amount_due || 0), 0);
    const advanceBalance = Number(selectedCustomer?.advance_balance || 0);
    const totalDue = invoices.length > 0
      ? invoiceDueTotal
      : Number(selectedCustomer?.total_due || 0);
    const netBalance = selectedCustomer ? Number(selectedCustomer.net_due ?? Math.max(totalDue - advanceBalance, 0)) : 0;
    // Any part of net_due not tied to a specific pending invoice (a ledger
    // debit, or an advance shortfall) - shown separately so the UI never
    // says "no pending invoices" while still showing a positive balance.
    const unallocatedBalance = Math.max(netBalance - invoiceDueTotal, 0);
    return {
      totalDue,
      advanceBalance,
      netBalance,
      unallocatedBalance,
      invoiceCount: invoices.length
    };
  }, [invoices, selectedCustomer]);

  // BRD Section 4: a payment is one ledger entry and is never auto-split
  // across invoices. This only ever previews what happens to the ONE
  // invoice the user explicitly picked below (if any) - never a waterfall
  // across the customer's other invoices.
  const selectedInvoice = useMemo(
    () => invoices.find((inv) => inv.id === parseInt(formData.invoice_id, 10)) || null,
    [invoices, formData.invoice_id]
  );

  const allocationPreview = useMemo(() => {
    const amount = Number(formData.amount || 0);
    if (!amount || !selectedInvoice) return null;
    const due = Number(selectedInvoice.amount_due || 0);
    const allocated = Math.min(amount, due);
    return { inv: selectedInvoice, allocated, remaining: Math.max(due - allocated, 0), overflow: Math.max(amount - due, 0) };
  }, [formData.amount, selectedInvoice]);

  const overpayment = useMemo(() => {
    const amount = Number(formData.amount || 0);
    // With no invoice selected, the whole amount is an unallocated advance.
    // With one selected, only what's left after settling it is the advance.
    const cap = selectedInvoice ? Number(selectedInvoice.amount_due || 0) : 0;
    return selectedInvoice ? Math.max(amount - cap, 0) : amount;
  }, [formData.amount, selectedInvoice]);

  const handleCustomerChange = (customerIdValue) => {
    const cust = customers.find(c => c.id === parseInt(customerIdValue, 10));
    let amountSuggestion = '';
    if (cust) {
      const netDue = Number(cust.net_due ?? Math.max(Number(cust.total_due || 0) - Number(cust.advance_balance || 0), 0));
      amountSuggestion = netDue > 0 ? String(Math.round(netDue)) : '';
    }
    setFormData(prev => ({
      ...prev,
      customer_id: customerIdValue,
      invoice_id: '',
      amount: amountSuggestion
    }));
    setShowInvoiceBreakdown(false);
  };

  const handleSubmitPayment = async () => {
    try {
      if (!formData.customer_id) {
        setMessageType('error');
        setMessage('Please select a customer');
        return;
      }
      if (!formData.amount || Number(formData.amount) <= 0) {
        setMessageType('error');
        setMessage('Please enter a valid amount');
        return;
      }
      if (!formData.payment_date) {
        setMessageType('error');
        setMessage('Please select a payment date');
        return;
      }
      if (!formData.payment_method) {
        setMessageType('error');
        setMessage('Please select a payment method');
        return;
      }

      setIsSubmitting(true);
      setMessageType('info');
      setMessage('Recording payment...');

      // BRD §4: this is one ledger entry. invoice_id is only sent when the
      // user explicitly picked one above - omitted, the whole amount is an
      // unallocated advance, never auto-split across the customer's invoices.
      const payload = {
        customer_id: parseInt(formData.customer_id, 10),
        invoice_id: formData.invoice_id ? parseInt(formData.invoice_id, 10) : undefined,
        amount: Number(formData.amount),
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        reference_number: formData.reference_number?.trim() || '',
        notes: formData.notes?.trim() || ''
      };

      await paymentService.create(payload);

      const customerName = selectedCustomer?.business_name || selectedCustomer?.name || 'Customer';
      setMessageType('success');
      setMessage(
        selectedInvoice
          ? `Payment of PKR ${Number(formData.amount).toLocaleString()} recorded for ${customerName} and applied to ${selectedInvoice.invoice_number}.${overpayment > 0 ? ` PKR ${overpayment.toLocaleString()} saved as advance balance.` : ''}`
          : `Payment of PKR ${Number(formData.amount).toLocaleString()} recorded for ${customerName} as an unallocated advance balance.`
      );
      
      setTimeout(() => {
        onClose();
        if (onPaymentSuccess) {
          onPaymentSuccess();
        }
      }, 2000);
    } catch (error) {
      console.error('Payment creation error:', error);
      let errorMessage = 'Failed to record payment';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      setMessageType('error');
      setMessage(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setFormData({
        customer_id: initialCustomerId || '',
        invoice_id: '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'cash',
        reference_number: '',
        notes: ''
      });
      setMessage('');
      setMessageType('info');
      setInvoices([]);
      setShowInvoiceBreakdown(false);
    }
  }, [isOpen, initialCustomerId]);

  const formatPKR = (amount) => `PKR ${Number(amount || 0).toLocaleString()}`;

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl border-2 border-slate-200 dark:border-slate-700 w-full max-w-lg max-h-[92vh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b-2 border-slate-200 dark:border-slate-700">
            <div className="text-center flex-1">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Record Payment</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Optionally allocate to one invoice below, or leave as an advance</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X size={20} className="text-slate-600 dark:text-slate-400" />
            </button>
          </div>

          {/* Customer Selector */}
          {!initialCustomerId && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Customer</label>
              <select
                value={formData.customer_id}
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent dark:bg-slate-800 dark:text-white transition-all duration-200 appearance-none cursor-pointer"
                disabled={isSubmitting}
              >
                <option value="">Choose a customer...</option>
                {customers.map((c) => {
                  const advance = Number(c.advance_balance || 0);
                  const net = Number(c.net_due ?? Math.max(Number(c.total_due || 0) - advance, 0));
                  const label = net > 0
                    ? `Due: PKR ${net.toLocaleString()}` 
                    : advance > 0 
                      ? `Advance: PKR ${advance.toLocaleString()}` 
                      : 'Settled';
                  return (
                    <option key={c.id} value={c.id}>
                      {c.business_name || c.name} — {label}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Customer Balance Card */}
          {selectedCustomer && (
            <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-800/60 dark:to-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Customer</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedCustomer.business_name || selectedCustomer.name}
                  </p>
                  {selectedCustomer.mobile && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{selectedCustomer.mobile}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Net Balance Due</p>
                  <p className={`text-lg font-bold ${customerBalance.netBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {customerBalance.netBalance < 0 
                      ? `−${formatPKR(Math.abs(customerBalance.netBalance))}` 
                      : formatPKR(customerBalance.netBalance)}
                  </p>
                </div>
              </div>

              {/* Balance breakdown grid */}
              <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-700">
                <div className="px-3 py-2.5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Total Invoiced</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {formatPKR(selectedCustomer.total_invoiced || 0)}
                  </p>
                </div>
                <div className="px-3 py-2.5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Amount Due</p>
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    {loadingInvoices ? '...' : formatPKR(customerBalance.totalDue)}
                  </p>
                </div>
                <div className="px-3 py-2.5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Advance Balance</p>
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatPKR(customerBalance.advanceBalance)}
                  </p>
                </div>
              </div>

              {/* Pending invoices - optional explicit allocation (BRD §4:
                  allocation is optional, never automatic/hidden) */}
              {!loadingInvoices && invoices.length > 0 && (
                <div className="border-t border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setShowInvoiceBreakdown(v => !v)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <FileText size={13} />
                      {invoices.length} Pending Invoice{invoices.length !== 1 ? 's' : ''} — optionally allocate this payment to one
                    </span>
                    {showInvoiceBreakdown ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  {showInvoiceBreakdown && (
                    <div className="px-3 pb-3 space-y-1.5 max-h-48 overflow-y-auto">
                      {invoices.map((inv, idx) => {
                        const due = Number(inv.amount_due || 0);
                        const isSelected = formData.invoice_id && parseInt(formData.invoice_id, 10) === inv.id;
                        return (
                          <button
                            type="button"
                            key={inv.id}
                            onClick={() => setFormData((prev) => ({ ...prev, invoice_id: isSelected ? '' : String(inv.id) }))}
                            className={`w-full flex items-center justify-between rounded-lg px-3 py-2 border text-xs transition-colors ${
                              isSelected
                                ? 'bg-emerald-50 border-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-600'
                                : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-600 hover:border-emerald-300'
                            }`}
                          >
                            <div className="text-left">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {idx + 1}. {inv.invoice_number}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                                {inv.invoice_date ? new Date(inv.invoice_date).toLocaleDateString() : ''}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                {formatPKR(due)}
                              </span>
                              {isSelected && (
                                <span className="ml-2 text-emerald-600 dark:text-emerald-400">Selected</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                      <p className="text-slate-500 dark:text-slate-400 pt-1">
                        {formData.invoice_id
                          ? 'This payment will be applied to the selected invoice; anything left over becomes advance balance.'
                          : 'No invoice selected — this entire payment will be recorded as an unallocated advance balance (never auto-split across invoices).'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {!loadingInvoices && invoices.length === 0 && selectedCustomer && (
                <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-700">
                  {customerBalance.unallocatedBalance > 0 ? (
                    <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                      <AlertCircle size={13} />
                      <span>No pending invoices — {formatPKR(customerBalance.unallocatedBalance)} is an unallocated customer balance (ledger adjustment)</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                      <CheckCircle size={13} />
                      <span>No pending invoices — any payment will be saved as advance</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Advance balance notice - shown when part/all of this payment
              won't land on an invoice (overpaying the selected invoice, or
              not selecting one while invoices are pending) */}
          {overpayment > 0 && selectedCustomer && (selectedInvoice || invoices.length > 0) && (
            <div className="flex items-start gap-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-3">
              <TrendingUp size={16} className="text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-blue-700 dark:text-blue-300">
                <p className="font-semibold">Advance Payment</p>
                <p>
                  {selectedInvoice
                    ? `${formatPKR(overpayment)} extra beyond ${selectedInvoice.invoice_number}'s balance will be saved as advance balance for ${selectedCustomer.business_name || selectedCustomer.name}.`
                    : `No invoice selected - ${formatPKR(overpayment)} will be saved as advance balance for ${selectedCustomer.business_name || selectedCustomer.name} instead of settling a pending invoice.`}
                </p>
              </div>
            </div>
          )}

          {/* Message */}
          {message && (
            <div className={`flex items-start gap-2.5 p-3 rounded-lg border text-sm ${
              messageType === 'success'
                ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-700 dark:text-green-300'
                : messageType === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-700 dark:text-red-300'
                  : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-300'
            }`}>
              {messageType === 'success' ? <CheckCircle size={16} className="flex-shrink-0 mt-0.5" /> : <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />}
              <span>{message}</span>
            </div>
          )}

          {/* Form Fields */}
          <div className="space-y-4">
            {/* Amount */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Payment Amount
                {customerBalance.netBalance > 0 && selectedCustomer && (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, amount: String(Math.round(customerBalance.netBalance)) }))}
                    className="ml-2 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-normal"
                  >
                    Use full balance ({formatPKR(customerBalance.netBalance)})
                  </button>
                )}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm font-semibold text-emerald-600">PKR</span>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData((prev) => ({ ...prev, amount: e.target.value }))}
                  className="w-full pl-14 pr-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent dark:bg-slate-800 dark:text-white transition-all duration-200 text-lg font-semibold"
                  placeholder="0"
                  min="1"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* Payment Date */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Payment Date</label>
              <input
                type="date"
                value={formData.payment_date}
                onChange={(e) => setFormData((prev) => ({ ...prev, payment_date: e.target.value }))}
                className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent dark:bg-slate-800 dark:text-white transition-all duration-200"
                disabled={isSubmitting}
              />
            </div>

            {/* Method + Reference */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Payment Method</label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData((prev) => ({ ...prev, payment_method: e.target.value }))}
                  className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent dark:bg-slate-800 dark:text-white transition-all duration-200 appearance-none cursor-pointer"
                  disabled={isSubmitting}
                >
                  <option value="cash">💵 Cash</option>
                  <option value="check">📋 Check</option>
                  <option value="bank_transfer">🏦 Bank Transfer</option>
                  <option value="credit_card">💳 Credit Card</option>
                  <option value="online">🌐 Online</option>
                  <option value="other">📝 Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Reference No.</label>
                <input
                  type="text"
                  value={formData.reference_number}
                  onChange={(e) => setFormData((prev) => ({ ...prev, reference_number: e.target.value }))}
                  className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent dark:bg-slate-800 dark:text-white transition-all duration-200"
                  placeholder="Optional"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Notes</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent dark:bg-slate-800 dark:text-white transition-all duration-200"
                placeholder="Add notes..."
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <Button 
              variant="secondary" 
              onClick={onClose} 
              disabled={isSubmitting} 
              className="flex-1 py-3 text-sm font-medium border border-slate-300 dark:border-slate-600"
            >
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={handleSubmitPayment} 
              disabled={isSubmitting || !formData.customer_id || !formData.amount} 
              className="flex-1 py-3 text-sm font-semibold bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 transition-all duration-200 shadow-lg border-0"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Recording...
                </span>
              ) : (
                `Record ${formData.amount ? formatPKR(formData.amount) : 'Payment'}`
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PaymentModal;
