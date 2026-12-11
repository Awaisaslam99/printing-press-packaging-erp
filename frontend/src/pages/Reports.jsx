import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import { reportAPI } from '../api/services';
import ReportWebView from '../components/ReportWebView';

const Reports = () => {
  const [selectedReport, setSelectedReport] = useState('customer-ledger');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const reportTypes = useMemo(
    () => [
      { id: 'customer-ledger', name: 'Customer Ledger' },
      { id: 'vendor-ledger', name: 'Vendor Ledger' },
      { id: 'invoice-summary', name: 'Invoice Summary' },
      { id: 'payments', name: 'Payments Report' },
      { id: 'expenses', name: 'Expenses Report' },
      { id: 'profit-loss', name: 'Profit & Loss' },
      { id: 'summary', name: 'Summary Report' }
    ],
    []
  );

  const currentReport = useMemo(
    () => reportTypes.find((r) => r.id === selectedReport),
    [reportTypes, selectedReport]
  );

  const fetchReport = useCallback(async () => {
    try {
      setError('');
      setLoading(true);

      const { startDate, endDate } = dateRange;
      let response;

      switch (selectedReport) {
        case 'customer-ledger':
          response = await reportAPI.getCustomerLedger(startDate, endDate);
          break;
        case 'vendor-ledger':
          response = await reportAPI.getVendorLedger(startDate, endDate);
          break;
        case 'invoice-summary':
          response = await reportAPI.getInvoiceSummary(startDate, endDate);
          break;
        case 'payments':
          response = await reportAPI.getPaymentReport(startDate, endDate);
          break;
        case 'expenses':
          response = await reportAPI.getExpenseReport(startDate, endDate);
          break;
        case 'profit-loss':
          response = await reportAPI.getProfitLoss(startDate, endDate);
          break;
        case 'summary':
          response = await reportAPI.getSummary(startDate, endDate);
          break;
        default:
          response = await reportAPI.getCustomerLedger(startDate, endDate);
      }

      const data = response?.data?.data;
      if (selectedReport === 'profit-loss') {
        if (!data) {
          setReportData([]);
        } else {
          setReportData(Array.isArray(data) ? data : [data]);
        }
      } else {
        setReportData(data || []);
      }
    } catch (e) {
      const message = e?.response?.data?.message || e?.message || 'Failed to load report';
      setError(message);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }, [dateRange, selectedReport]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handlePrint = () => {
    setShowPrintPreview(true);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports</h1>
        <p className="text-gray-600">Generate and view business reports</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Report Type
            </label>
            <select
              value={selectedReport}
              onChange={(e) => setSelectedReport(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {reportTypes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Report Data */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">
              {currentReport?.name} Report
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="px-3 py-1.5 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors flex items-center gap-1"
                disabled={loading}
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {Array.isArray(reportData) && reportData.length > 0 && Object.keys(reportData[0]).map((key) => (
                  <th key={key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {Array.isArray(reportData) && reportData.map((row, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  {Object.values(row).map((value, cellIndex) => (
                    <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {typeof value === 'number' ? value.toLocaleString() : value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {loading && (
          <div className="p-8 text-center text-gray-500">
            <p>Loading report...</p>
          </div>
        )}

        {!!error && !loading && (
          <div className="p-8 text-center text-red-600">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && (!Array.isArray(reportData) || reportData.length === 0) && (
          <div className="p-8 text-center text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No data available for this report</p>
          </div>
        )}
      </div>

      <ReportWebView
        reportId={selectedReport}
        data={reportData}
        dateRange={dateRange}
        isOpen={showPrintPreview}
        onClose={() => setShowPrintPreview(false)}
      />
    </div>
  );
};

export default Reports;
