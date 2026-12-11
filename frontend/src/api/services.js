import client from './client';

// Authentication APIs
export const authAPI = {
  register: (data) => client.post('/auth/register', data),
  login: (email, password) => client.post('/auth/login', { email, password }),
  refreshToken: (refreshToken) => client.post('/auth/refresh', { refreshToken }),
  getProfile: () => client.get('/auth/profile'),
  changePassword: (oldPassword, newPassword) => 
    client.post('/auth/change-password', { old_password: oldPassword, new_password: newPassword }),
  logout: () => client.post('/auth/logout')
};

// Customer APIs
export const customerAPI = {
  getAll: (limit = 100, offset = 0) => 
    client.get('/customers', { params: { limit, offset } }),
  getById: (id) => client.get(`/customers/${id}`),
  create: (data) => client.post('/customers', data),
  update: (id, data) => client.put(`/customers/${id}`, data),
  delete: (id) => client.delete(`/customers/${id}`),
  getInvoices: (id, limit = 100, offset = 0) => 
    client.get(`/customers/${id}/invoices`, { params: { limit, offset } })
};

// Invoice APIs
export const invoiceAPI = {
  getAll: (limit = 100, offset = 0) => 
    client.get('/invoices', { params: { limit, offset } }),
  getById: (id) => client.get(`/invoices/${id}`),
  create: (data) => client.post('/invoices', data),
  update: (id, data) => client.put(`/invoices/${id}`, data),
  delete: (id) => client.delete(`/invoices/${id}`),
  getOutstanding: () => client.get('/invoices/outstanding'),
  getByCustomer: (customerId, limit = 100, offset = 0) => 
    client.get(`/invoices/customer/${customerId}`, { params: { limit, offset } })
};

// Payment APIs
export const paymentAPI = {
  getAll: (limit = 100, offset = 0) => 
    client.get('/payments', { params: { limit, offset } }),
  getById: (id) => client.get(`/payments/${id}`),
  create: (data) => client.post('/payments', data),
  update: (id, data) => client.put(`/payments/${id}`, data),
  delete: (id) => client.delete(`/payments/${id}`),
  reconcile: (id) => client.post(`/payments/${id}/reconcile`),
  getUnreconciled: (limit = 100, offset = 0) => 
    client.get('/payments/unreconciled', { params: { limit, offset } }),
  getByInvoice: (invoiceId, limit = 100, offset = 0) => 
    client.get(`/payments/invoice/${invoiceId}`, { params: { limit, offset } }),
  getByCustomer: (customerId, limit = 100, offset = 0) => 
    client.get(`/payments/customer/${customerId}`, { params: { limit, offset } })
};

// Expense APIs
export const expenseAPI = {
  getAll: (limit = 100, offset = 0) => 
    client.get('/expenses', { params: { limit, offset } }),
  getById: (id) => client.get(`/expenses/${id}`),
  create: (data) => client.post('/expenses', data),
  update: (id, data) => client.put(`/expenses/${id}`, data),
  delete: (id) => client.delete(`/expenses/${id}`),
  approve: (id) => client.post(`/expenses/${id}/approve`),
  reject: (id) => client.post(`/expenses/${id}/reject`),
  getPending: (limit = 100, offset = 0) => 
    client.get('/expenses/pending', { params: { limit, offset } }),
  getByCategory: (category, limit = 100, offset = 0) => 
    client.get(`/expenses/category/${category}`, { params: { limit, offset } }),
  getByStatus: (status, limit = 100, offset = 0) => 
    client.get(`/expenses/status/${status}`, { params: { limit, offset } })
};

// Report APIs
export const reportAPI = {
  getDashboardMetrics: () => client.get('/reports/dashboard/metrics'),
  getDailyReport: (date) => client.get(`/reports/daily/${date}`),
  getMonthlyReport: (year, month) => client.get(`/reports/monthly/${year}/${month}`),
  getOutstandingInvoices: () => client.get('/reports/outstanding-invoices'),
  getCustomerLedger: (startDate, endDate) =>
    client.get('/reports/customer-ledger', { params: { startDate, endDate } }),
  getInvoiceSummary: (startDate, endDate) =>
    client.get('/reports/invoice-summary', { params: { startDate, endDate } }),
  getRevenueReport: (startDate, endDate) => 
    client.get('/reports/revenue', { params: { startDate, endDate } }),
  getExpenseReport: (startDate, endDate) => 
    client.get('/reports/expenses', { params: { startDate, endDate } }),
  getPaymentReport: (startDate, endDate) => 
    client.get('/reports/payments', { params: { startDate, endDate } }),
  getCustomerReport: () => client.get('/reports/customers'),
  getProfitLoss: (startDate, endDate) =>
    client.get('/reports/profit-loss', { params: { startDate, endDate } }),
  getSummary: (startDate, endDate) =>
    client.get('/reports/summary', { params: { startDate, endDate } }),
  getVendorLedger: (startDate, endDate) =>
    client.get('/reports/vendor-ledger', { params: { startDate, endDate } }),
  getJobStats: () => client.get('/reports/job-stats'),
  getMachineProduction: (startDate, endDate) =>
    client.get('/reports/machine-production', { params: { startDate, endDate } }),
  getWastageReport: (startDate, endDate) =>
    client.get('/reports/wastage', { params: { startDate, endDate } }),
  getJobCostingRanked: (limit = 5) =>
    client.get('/reports/job-costing-ranked', { params: { limit } })
};

export const ledgerEntryAPI = {
  getAll: (customerId, limit = 100, offset = 0) =>
    client.get('/ledger-entries', { params: { customerId, limit, offset } }),
  create: (data) => client.post('/ledger-entries', data),
  delete: (id) => client.delete(`/ledger-entries/${id}`)
};

export default {
  authAPI,
  customerAPI,
  invoiceAPI,
  paymentAPI,
  expenseAPI,
  reportAPI
};
