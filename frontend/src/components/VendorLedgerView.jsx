import { useEffect, useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import Modal from './ui/Modal';
import VendorStatement from './VendorStatement';
import { getVendorLedger, materialPurchaseService, outsourcedTransactionService, vendorPaymentService } from '../services/inventoryService';

const formatPKR = (amount) => `PKR ${Number(amount || 0).toLocaleString()}`;

const VendorLedgerView = () => {
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedPartner, setSelectedPartner] = useState(null);
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [showStatementPreview, setShowStatementPreview] = useState(false);
  const [statementDateRange, setStatementDateRange] = useState({ startDate: '', endDate: '' });
  const [statementLoading, setStatementLoading] = useState(false);
  const [statementError, setStatementError] = useState('');
  const [statementPurchases, setStatementPurchases] = useState([]);
  const [statementOutsourced, setStatementOutsourced] = useState([]);
  const [statementPayments, setStatementPayments] = useState([]);

  const fetchLedger = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getVendorLedger();
      setLedger(res?.data || []);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load vendor ledger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const openStatementModal = (partner) => {
    setSelectedPartner(partner);
    setStatementError('');
    setStatementDateRange({ startDate: '', endDate: '' });
    setShowStatementModal(true);
  };

  const applyStatementPreset = (preset) => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const endDate = `${yyyy}-${mm}-${dd}`;

    if (preset === 'weekly') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      const sY = start.getFullYear();
      const sM = String(start.getMonth() + 1).padStart(2, '0');
      const sD = String(start.getDate()).padStart(2, '0');
      setStatementDateRange({ startDate: `${sY}-${sM}-${sD}`, endDate });
      return;
    }
    if (preset === 'monthly') {
      setStatementDateRange({ startDate: `${yyyy}-${mm}-01`, endDate });
      return;
    }
    if (preset === 'yearly') {
      setStatementDateRange({ startDate: `${yyyy}-01-01`, endDate });
    }
  };

  const generateStatement = async () => {
    try {
      if (!selectedPartner?.id) return;
      setStatementLoading(true);
      setStatementError('');

      const [purchasesRes, outsourcedRes, paymentsRes] = await Promise.all([
        materialPurchaseService.getAll({ partnerId: selectedPartner.id, limit: 1000 }),
        outsourcedTransactionService.getAll({ partnerId: selectedPartner.id, limit: 1000 }),
        vendorPaymentService.getAll({ partnerId: selectedPartner.id, limit: 1000 })
      ]);

      setStatementPurchases(purchasesRes.data || []);
      setStatementOutsourced(outsourcedRes.data || []);
      setStatementPayments(paymentsRes.data || []);
      setShowStatementModal(false);
      setShowStatementPreview(true);
    } catch (e) {
      setStatementError(e?.response?.data?.message || e.message || 'Failed to load statement data');
    } finally {
      setStatementLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Computed from purchases, outsourced charges and payments - mirrors the customer ledger.
        </p>
        <Button variant="secondary" onClick={fetchLedger} disabled={loading}>
          <RefreshCw size={14} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800">
            <tr className="text-left text-slate-500 dark:text-slate-400">
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Opening</th>
              <th className="px-4 py-3 text-right">Purchases</th>
              <th className="px-4 py-3 text-right">Outsourced</th>
              <th className="px-4 py-3 text-right">Payments</th>
              <th className="px-4 py-3 text-right">Balance</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
            ) : ledger.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">No vendors found</td></tr>
            ) : (
              ledger.map((v) => (
                <tr key={v.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{v.name}</td>
                  <td className="px-4 py-3 text-slate-500">{v.partner_type}</td>
                  <td className="px-4 py-3 text-right">{formatPKR(v.opening_balance)}</td>
                  <td className="px-4 py-3 text-right">{formatPKR(v.total_purchases)}</td>
                  <td className="px-4 py-3 text-right">{formatPKR(v.total_outsourced_charges)}</td>
                  <td className="px-4 py-3 text-right">{formatPKR(v.total_payments)}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${v.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatPKR(v.balance)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:underline text-xs font-medium"
                      onClick={() => openStatementModal(v)}
                    >
                      <FileText size={14} />
                      Statement
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={showStatementModal}
        onClose={() => {
          setShowStatementModal(false);
          setStatementError('');
        }}
        title="Vendor Statement"
      >
        <div className="space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{selectedPartner?.name}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Select date range to generate statement</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <Button variant="secondary" onClick={() => applyStatementPreset('weekly')}>Weekly</Button>
            <Button variant="secondary" onClick={() => applyStatementPreset('monthly')}>Monthly</Button>
            <Button variant="secondary" onClick={() => applyStatementPreset('yearly')}>Yearly</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Start Date</label>
              <Input
                type="date"
                value={statementDateRange.startDate}
                onChange={(e) => setStatementDateRange({ ...statementDateRange, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">End Date</label>
              <Input
                type="date"
                value={statementDateRange.endDate}
                onChange={(e) => setStatementDateRange({ ...statementDateRange, endDate: e.target.value })}
              />
            </div>
          </div>

          {statementError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {statementError}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowStatementModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button variant="primary" onClick={generateStatement} disabled={statementLoading || !selectedPartner?.id} className="flex-1">
              {statementLoading ? 'Generating...' : 'Generate Statement'}
            </Button>
          </div>
        </div>
      </Modal>

      <VendorStatement
        partner={selectedPartner}
        purchases={statementPurchases}
        outsourcedTransactions={statementOutsourced}
        vendorPayments={statementPayments}
        dateRange={statementDateRange}
        isOpen={showStatementPreview}
        onClose={() => setShowStatementPreview(false)}
      />
    </div>
  );
};

export default VendorLedgerView;
