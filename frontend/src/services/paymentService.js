import apiClient from '../api/client';

export const paymentService = {
  // Get all payments with pagination
  getAll: async (options = {}) => {
    const { limit = 20, offset = 0, includeCount = false } = options;
    const countParam = includeCount ? '&includeCount=true' : '';
    const response = await apiClient.get(`/payments?limit=${limit}&offset=${offset}${countParam}`);
    return response.data;
  },

  // Get payment by ID
  getById: async (id) => {
    const response = await apiClient.get(`/payments/${id}`);
    return response.data;
  },

  // Create new payment
  create: async (paymentData) => {
    const response = await apiClient.post('/payments', paymentData);
    return response.data;
  },

  // Update payment
  update: async (id, paymentData) => {
    const response = await apiClient.put(`/payments/${id}`, paymentData);
    return response.data;
  },

  // Delete payment
  delete: async (id) => {
    await apiClient.delete(`/payments/${id}`);
  },

  // Reconcile payment
  reconcile: async (id) => {
    const response = await apiClient.post(`/payments/${id}/reconcile`);
    return response.data;
  },

  // Get payments by invoice with pagination
  getByInvoice: async (invoiceId, options = {}) => {
    const { limit = 20, offset = 0, includeCount = false } = options;
    const countParam = includeCount ? '&includeCount=true' : '';
    const response = await apiClient.get(`/payments/invoice/${invoiceId}?limit=${limit}&offset=${offset}${countParam}`);
    return response.data;
  },

  // Get payments by customer with pagination
  getByCustomer: async (customerId, options = {}) => {
    const { limit = 20, offset = 0, includeCount = false } = options;
    const countParam = includeCount ? '&includeCount=true' : '';
    const response = await apiClient.get(`/payments/customer/${customerId}?limit=${limit}&offset=${offset}${countParam}`);
    return response.data;
  },

  // Get unreconciled payments with pagination
  getUnreconciled: async (options = {}) => {
    const { limit = 20, offset = 0, includeCount = false } = options;
    const countParam = includeCount ? '&includeCount=true' : '';
    const response = await apiClient.get(`/payments/unreconciled?limit=${limit}&offset=${offset}${countParam}`);
    return response.data;
  },

  getStatistics: async (options = {}) => {
    const { startDate, endDate } = options;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const url = params.toString() ? `/payments/statistics?${params.toString()}` : '/payments/statistics';
    const response = await apiClient.get(url);
    return response.data;
  }
};
