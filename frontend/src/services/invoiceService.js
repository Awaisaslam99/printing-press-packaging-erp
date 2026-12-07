import apiClient from '../api/client';

export const invoiceService = {
  // Get all invoices with pagination
  getAll: async (options = {}) => {
    const { limit = 20, offset = 0, includeCount = false } = options;
    const countParam = includeCount ? '&includeCount=true' : '';
    const response = await apiClient.get(`/invoices?limit=${limit}&offset=${offset}${countParam}`);
    return response.data;
  },

  // Get invoice by ID
  getById: async (id) => {
    const response = await apiClient.get(`/invoices/${id}`);
    return response.data;
  },

  // Create new invoice
  create: async (invoiceData) => {
    const response = await apiClient.post('/invoices', invoiceData);
    return response.data;
  },

  // Update invoice
  update: async (id, invoiceData) => {
    const response = await apiClient.put(`/invoices/${id}`, invoiceData);
    return response.data;
  },

  // Delete invoice
  delete: async (id) => {
    await apiClient.delete(`/invoices/${id}`);
  },

  // Get invoices by customer with pagination
  getByCustomer: async (customerId, options = {}) => {
    const { limit = 20, offset = 0, includeCount = false } = options;
    const countParam = includeCount ? '&includeCount=true' : '';
    const response = await apiClient.get(`/invoices/customer/${customerId}?limit=${limit}&offset=${offset}${countParam}`);
    return response.data;
  }
};
