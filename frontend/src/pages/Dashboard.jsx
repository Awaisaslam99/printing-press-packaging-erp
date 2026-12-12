import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Users, FileText, DollarSign, Building, User, Smartphone, CreditCard, MapPin, CheckCircle, AlertCircle, Clock, Package, Factory, Briefcase, AlertTriangle } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuthStore } from '../store/authStore';
import { reportAPI, customerAPI } from '../api/services';
import { getLowStockMaterials } from '../services/productionService';

const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metrics, setMetrics] = useState({
    outstanding: 0,
    customers: 0,
    invoices: 0,
    revenue: 0
  });
  const [revenueData, setRevenueData] = useState([]);
  const [expenseData, setExpenseData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  const isManagement = user?.role === 'admin' || user?.role === 'manager';
  const canSeeFinancials = isManagement || user?.role === 'accountant';

  const [lowStock, setLowStock] = useState([]);
  const [jobStats, setJobStats] = useState(null);
  const [machineProduction, setMachineProduction] = useState([]);
  const [vendorBalances, setVendorBalances] = useState([]);
  const [wastage, setWastage] = useState(null);
  const [jobCostingRanked, setJobCostingRanked] = useState({ top: [], bottom: [] });

  useEffect(() => {
    fetchDashboardData();
    fetchExtendedData();
  }, []);

  const fetchExtendedData = async () => {
    try {
      if (canSeeFinancials) {
        const [lowStockRes, vendorLedgerRes] = await Promise.all([
          getLowStockMaterials(),
          reportAPI.getVendorLedger()
        ]);
        setLowStock(lowStockRes?.data || []);
        setVendorBalances((vendorLedgerRes?.data?.data || []).filter((v) => v.balance > 0));
      }

      if (isManagement) {
        const [jobStatsRes, machineProdRes, wastageRes, jobCostingRes] = await Promise.all([
          reportAPI.getJobStats(),
          reportAPI.getMachineProduction(),
          reportAPI.getWastageReport(),
          reportAPI.getJobCostingRanked(5)
        ]);
        setJobStats(jobStatsRes?.data?.data || null);
        setMachineProduction(machineProdRes?.data?.data || []);
        setWastage(wastageRes?.data?.data || null);
        setJobCostingRanked(jobCostingRes?.data?.data || { top: [], bottom: [] });
      }
    } catch (error) {
      console.error('Error fetching extended dashboard data:', error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Get current date and calculate date ranges
      const now = new Date();
      const currentYear = now.getFullYear();
      const startOfYear = `${currentYear}-01-01`;
      const endOfYear = `${currentYear}-12-31`;
      
      const formatPKR = (amount) => {
        return `PKR ${Number(amount || 0).toLocaleString()}`;
      };

      // Fetch dashboard metrics
      const [metricsResponse, outstandingInvoicesResponse] = await Promise.all([
        reportAPI.getDashboardMetrics(),
        reportAPI.getOutstandingInvoices()
      ]);

      console.log('Dashboard API Response:', metricsResponse);
      const metricsData = metricsResponse.data.data;
      console.log('Metrics Data:', metricsData);

      const outstandingInvoices = outstandingInvoicesResponse?.data?.data || [];
      const computedOutstanding = outstandingInvoices.reduce((sum, invoice) => {
        const total = Number(invoice?.total_amount || 0);
        const paid = Number(invoice?.amount_paid || 0);
        return sum + Math.max(total - paid, 0);
      }, 0);
      
      setMetrics({
        outstanding: computedOutstanding || metricsData.total_due || 0,
        customers: metricsData.customers || 0,
        invoices: metricsData.invoices || 0,
        revenue: metricsData.total_sales || 0
      });
      
      // Fetch revenue data for the current year
      const summaryResponse = await reportAPI.getSummary(startOfYear, endOfYear);
      const summaryData = summaryResponse.data.data;
      
      // Process monthly revenue data
      const monthlyRevenue = {};
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      summaryData.forEach(item => {
        const date = new Date(item.period);
        const monthName = months[date.getMonth()];
        
        if (!monthlyRevenue[monthName]) {
          monthlyRevenue[monthName] = 0;
        }
        monthlyRevenue[monthName] += item.sales || 0;
      });
      
      const revenueChartData = months.map(month => ({
        month,
        revenue: monthlyRevenue[month] || 0
      }));
      
      setRevenueData(revenueChartData);
      
      // Fetch expense data
      const expensesResponse = await reportAPI.getExpenseReport(startOfYear, endOfYear);
      const expensesData = expensesResponse.data.data;
      
      // Process expense data by category
      const expensesByCategory = {};
      
      expensesData.forEach(expense => {
        const category = expense.category || 'Other';
        if (!expensesByCategory[category]) {
          expensesByCategory[category] = 0;
        }
        expensesByCategory[category] += expense.amount || 0;
      });
      
      const expenseChartData = Object.entries(expensesByCategory).map(([category, amount]) => ({
        category,
        amount
      }));
      
      setExpenseData(expenseChartData);
      
      // Fetch recent activity (customers, payments, invoices, and expenses)
      const [customersResponse, invoicesResponse, paymentsResponse, expensesDataResponse] = await Promise.all([
        customerAPI.getAll(5, 0), // Get last 5 customers
        reportAPI.getInvoiceSummary(startOfYear, endOfYear),
        reportAPI.getPaymentReport(startOfYear, endOfYear),
        reportAPI.getExpenseReport(startOfYear, endOfYear)
      ]);
      
      const customers = customersResponse.data.data.slice(0, 3);
      const invoices = invoicesResponse.data.data.slice(0, 3);
      const payments = paymentsResponse.data.data.slice(0, 3);
      const expenses = expensesDataResponse.data.data.slice(0, 3);
      
      const activities = [];
      
      // Add customer activities
      customers.forEach(customer => {
        activities.push({
          type: 'Customer',
          icon: 'Users',
          description: `New customer ${customer.name} added${customer.business_name ? ` (${customer.business_name})` : ''}`,
          details: `Mobile: ${customer.mobile || 'N/A'} | Type: ${customer.customer_type || 'N/A'}`,
          amount: null,
          time: formatRelativeTime(customer.created_at),
          status: customer.status === 'active' ? 'success' : 'warning',
          customerType: customer.customer_type,
          customerName: customer.name,
          businessName: customer.business_name
        });
      });
      
      // Add invoice activities
      invoices.forEach(invoice => {
        activities.push({
          type: 'Invoice',
          icon: 'FileText',
          description: `Invoice ${invoice.invoice_number} created`,
          details: `Customer: ${invoice.customer_name} | Amount: ${formatPKR(invoice.total_amount || 0)}`,
          amount: invoice.total_amount || 0,
          time: formatRelativeTime(invoice.invoice_date),
          status: invoice.status === 'paid' ? 'success' : invoice.status === 'partial' ? 'warning' : 'pending',
          invoiceNumber: invoice.invoice_number,
          customerName: invoice.customer_name
        });
      });
      
      // Add payment activities
      payments.forEach(payment => {
        activities.push({
          type: 'Payment',
          icon: 'DollarSign',
          description: `Payment received from ${payment.customer}`,
          details: `Method: ${payment.method || 'N/A'} | Amount: ${formatPKR(payment.amount || 0)}`,
          amount: payment.amount || 0,
          time: formatRelativeTime(payment.payment_date),
          status: 'success',
          paymentMethod: payment.method,
          customerName: payment.customer
        });
      });
      
      // Add expense activities
      expenses.forEach(expense => {
        activities.push({
          type: 'Expense',
          icon: 'TrendingUp',
          description: `Expense: ${expense.description || expense.category}`,
          details: `Category: ${expense.category || 'N/A'} | Amount: ${formatPKR(expense.amount || 0)}`,
          amount: expense.amount || 0,
          time: formatRelativeTime(expense.date),
          status: 'pending',
          expenseCategory: expense.category,
          expenseDescription: expense.description
        });
      });
      
      // Sort all activities by time (most recent first)
      activities.sort((a, b) => {
        const timeA = a.time.includes('ago') ? 0 : new Date(a.time).getTime();
        const timeB = b.time.includes('ago') ? 0 : new Date(b.time).getTime();
        return timeB - timeA;
      });
      
      setRecentActivity(activities.slice(0, 8));
      
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(
        err?.response?.status === 401
          ? 'Your session has expired. Please log in again to see live data.'
          : err?.response?.status === 429
            ? 'Too many requests right now - the dashboard will retry shortly.'
            : 'Could not load dashboard data. Check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatRelativeTime = (dateString) => {
    if (!dateString) return 'Unknown time';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  const formatPKR = (amount) => {
    return `PKR ${Number(amount || 0).toLocaleString()}`;
  };

  // Chart Y-axis labels need to stay short (e.g. "16M" not "16,000,000") or
  // they get clipped by the chart's left margin - recharts doesn't resize
  // the plot area to fit long tick labels automatically.
  const formatCompactNumber = (value) => {
    const num = Number(value || 0);
    if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}M`;
    if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(num % 1_000 === 0 ? 0 : 1)}K`;
    return num.toLocaleString();
  };

  const StatCard = ({ icon: Icon, label, value, trend, color }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -2 }}
      className="card p-6 transition-shadow duration-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400 leading-snug">{label}</p>
        <div className={`p-2.5 rounded-lg shrink-0 ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-900 dark:text-white break-words leading-tight">{value}</p>
      {trend && (
        <p className="text-xs text-green-600 dark:text-green-400 mt-2 flex items-center gap-1">
          <TrendingUp size={14} /> {trend}% from last month
        </p>
      )}
    </motion.div>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          Welcome back, {user?.firstName}! Here's your financial overview.
        </p>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
        >
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400 text-sm">
            <AlertCircle size={18} />
            {error}
          </div>
          <button
            type="button"
            onClick={fetchDashboardData}
            className="shrink-0 text-sm font-medium text-red-700 dark:text-red-400 hover:underline"
          >
            Retry
          </button>
        </motion.div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <>
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          icon={DollarSign}
          label="Outstanding Amount"
          value={formatPKR(metrics.outstanding)}
          trend={null}
          color="bg-red-600"
        />
        <StatCard
          icon={Users}
          label="Total Customers"
          value={metrics.customers}
          trend={null}
          color="bg-blue-600"
        />
        <StatCard
          icon={FileText}
          label="Total Invoices"
          value={metrics.invoices}
          trend={null}
          color="bg-purple-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Revenue"
          value={formatPKR(metrics.revenue)}
          trend={null}
          color="bg-green-600"
        />
      </div>

      {/* Production & Vendor overview (role-gated) */}
      {(canSeeFinancials || isManagement) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {isManagement && jobStats && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase size={18} className="text-slate-500" />
                <h2 className="font-semibold text-slate-900 dark:text-white">Job Status</h2>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Pending</span><span className="font-semibold">{jobStats.pending}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">In Progress</span><span className="font-semibold">{jobStats.in_progress}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Done</span><span className="font-semibold">{jobStats.done}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">On Hold</span><span className="font-semibold">{jobStats.on_hold}</span></div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2 mt-2"><span className="text-slate-700 dark:text-slate-300 font-medium">Total</span><span className="font-bold">{jobStats.total}</span></div>
              </div>
            </motion.div>
          )}

          {canSeeFinancials && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle size={18} className="text-amber-500" />
                <h2 className="font-semibold text-slate-900 dark:text-white">Low Stock Materials</h2>
              </div>
              {lowStock.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">All materials are above their threshold.</p>
              ) : (
                <div className="space-y-2 text-sm max-h-48 overflow-auto">
                  {lowStock.map((m) => (
                    <div key={m.id} className="flex justify-between">
                      <span className="text-slate-700 dark:text-slate-300">{m.name}</span>
                      <span className="font-semibold text-red-600 dark:text-red-400">{m.current_stock} {m.unit}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {canSeeFinancials && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign size={18} className="text-slate-500" />
                <h2 className="font-semibold text-slate-900 dark:text-white">Vendor Balances Owed</h2>
              </div>
              {vendorBalances.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No outstanding vendor balances.</p>
              ) : (
                <div className="space-y-2 text-sm max-h-48 overflow-auto">
                  {vendorBalances.slice(0, 8).map((v) => (
                    <div key={v.id} className="flex justify-between">
                      <span className="text-slate-700 dark:text-slate-300">{v.name}</span>
                      <span className="font-semibold">{formatPKR(v.balance)}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>
      )}

      {isManagement && machineProduction.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Factory size={18} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Machine-wise Production</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 pr-4">Machine</th>
                  <th className="py-2 pr-4">Operations</th>
                  <th className="py-2 pr-4">Processed</th>
                  <th className="py-2 pr-4">Rejected</th>
                  <th className="py-2 pr-4">Wastage</th>
                </tr>
              </thead>
              <tbody>
                {machineProduction.map((m) => (
                  <tr key={m.machine_id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-4 font-medium text-slate-900 dark:text-white">{m.machine_name}</td>
                    <td className="py-2 pr-4">{m.operations_count}</td>
                    <td className="py-2 pr-4">{m.total_processed}</td>
                    <td className="py-2 pr-4">{m.total_rejected}</td>
                    <td className="py-2 pr-4">{m.total_wastage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {isManagement && wastage && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Package size={18} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Wastage Report</h2>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm mb-4">
            <div><p className="text-xs text-slate-500">Total Processed</p><p className="font-bold">{wastage.total_processed}</p></div>
            <div><p className="text-xs text-slate-500">Total Rejected</p><p className="font-bold text-amber-600">{wastage.total_rejected}</p></div>
            <div><p className="text-xs text-slate-500">Total Wastage</p><p className="font-bold text-red-600">{wastage.total_wastage}</p></div>
          </div>
          {wastage.by_operation.length > 0 && (
            <div className="space-y-1 text-sm">
              {wastage.by_operation.map((o, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="text-slate-700 dark:text-slate-300">{o.operation_name}</span>
                  <span className="text-slate-500">{o.total_wastage} wastage / {o.total_processed} processed</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {isManagement && (jobCostingRanked.top.length > 0 || jobCostingRanked.bottom.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
            <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Most Profitable Jobs</h2>
            <div className="space-y-2 text-sm">
              {jobCostingRanked.top.map((j) => (
                <div key={j.job_id} className="flex justify-between">
                  <span className="text-slate-700 dark:text-slate-300">{j.job_number} - {j.customer_name}</span>
                  <span className="font-semibold text-green-600">{formatPKR(j.margin)}</span>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
            <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Least Profitable Jobs</h2>
            <div className="space-y-2 text-sm">
              {jobCostingRanked.bottom.map((j) => (
                <div key={j.job_id} className="flex justify-between">
                  <span className="text-slate-700 dark:text-slate-300">{j.job_number} - {j.customer_name}</span>
                  <span className={`font-semibold ${j.margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatPKR(j.margin)}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="card p-6"
        >
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={formatCompactNumber} width={55} />
              <Tooltip
                formatter={(value) => formatPKR(value)}
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#f1f5f9'
                }}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#0ea5e9"
                strokeWidth={2}
                dot={{ fill: '#0ea5e9', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

{/* Expense Chart */}
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3, delay: 0.2 }}
  className="card p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all duration-300"
>
  <div className="flex items-center justify-between mb-6">
    <div>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
        Expenses by Category
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
        Expense distribution across categories
      </p>
    </div>

    <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-900/30">
      <TrendingUp size={20} className="text-teal-700 dark:text-teal-400" />
    </div>
  </div>

  <div className="rounded-xl border border-slate-100 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-800/40 p-3">
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={expenseData}
        margin={{ top: 10, right: 10, left: 5, bottom: 5 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#cbd5e1"
          opacity={0.6}
          vertical={false}
        />

        <XAxis
          dataKey="category"
          stroke="#64748b"
          tick={{ fill: '#64748b', fontSize: 12 }}
          axisLine={{ stroke: '#cbd5e1' }}
          tickLine={false}
        />

        <YAxis
          stroke="#64748b"
          tick={{ fill: '#64748b', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={formatCompactNumber}
          width={55}
        />

        <Tooltip
          cursor={{ fill: 'rgba(42, 127, 131, 0.08)' }}
          contentStyle={{
            backgroundColor: '#183B56',
            border: '1px solid #2A7F83',
            borderRadius: '10px',
            color: '#ffffff',
            padding: '10px 14px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)'
          }}
          formatter={(value) => [formatPKR(value), 'Expense']}
        />

        <Bar
          dataKey="amount"
          fill="#2A7F83"
          radius={[8, 8, 0, 0]}
          maxBarSize={55}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>

  {expenseData.length === 0 && (
    <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-3">
      No expense data available for this year.
    </p>
  )}
</motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Recent Activity</h2>
        <div className="space-y-3">
          {recentActivity.length > 0 ? (
            recentActivity.map((activity, idx) => {
              const getActivityIcon = (type, icon) => {
                const iconProps = { size: 18, className: "text-slate-600 dark:text-slate-400" };
                switch (type) {
                  case 'Customer':
                    return icon === 'Users' ? <Users {...iconProps} /> : <User {...iconProps} />;
                  case 'Invoice':
                    return <FileText {...iconProps} />;
                  case 'Payment':
                    return <DollarSign {...iconProps} />;
                  case 'Expense':
                    return <TrendingUp {...iconProps} />;
                  default:
                    return <Clock {...iconProps} />;
                }
              };

              const getStatusColor = (status) => {
                switch (status) {
                  case 'success':
                    return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
                  case 'warning':
                    return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
                  case 'pending':
                    return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
                  default:
                    return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
                }
              };

              const getTypeColor = (type) => {
                switch (type) {
                  case 'Customer':
                    return 'text-blue-600 dark:text-blue-400';
                  case 'Invoice':
                    return 'text-purple-600 dark:text-purple-400';
                  case 'Payment':
                    return 'text-green-600 dark:text-green-400';
                  case 'Expense':
                    return 'text-orange-600 dark:text-orange-400';
                  default:
                    return 'text-slate-600 dark:text-slate-400';
                }
              };

              return (
                <div key={idx} className="flex items-start justify-between p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
                      {getActivityIcon(activity.type, activity.icon)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <p className={`font-semibold text-sm ${getTypeColor(activity.type)}`}>
                          {activity.type}
                        </p>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(activity.status)}`}>
                          {activity.status}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white mb-1">
                        {activity.description}
                      </p>
                      {activity.details && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                          {activity.details}
                        </p>
                      )}
                      <div className="flex items-center space-x-4 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center space-x-1">
                          <Clock size={12} />
                          <span>{activity.time}</span>
                        </span>
                        {activity.amount !== null && activity.amount !== undefined && (
                          <span className="font-medium">
                            Amount: {formatPKR(activity.amount)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8">
              <Clock size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <p className="text-slate-500 dark:text-slate-400">No recent activity found</p>
            </div>
          )}
        </div>
      </motion.div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
