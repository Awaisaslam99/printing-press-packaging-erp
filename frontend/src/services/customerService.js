import apiClient from '../api/client';

export const customerService = {
  // Get all customers with pagination and optional server-side search
  getAll: async (options = {}) => {
    const { limit = 20, offset = 0, search = '' } = options;
    const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
    const response = await apiClient.get(`/customers?limit=${limit}&offset=${offset}${searchParam}`);
    return response.data;
  },

  // Get customer by ID
  getById: async (id) => {
    const response = await apiClient.get(`/customers/${id}`);
    return response.data;
  },

  // Create new customer
  create: async (customerData) => {
    const response = await apiClient.post('/customers', customerData);
    return response.data;
  },

  // Update customer
  update: async (id, customerData) => {
    const response = await apiClient.put(`/customers/${id}`, customerData);
    return response.data;
  },

  // Delete customer
  delete: async (id, deleteWithInvoices = false) => {
    const url = deleteWithInvoices ? `/customers/${id}?deleteWithInvoices=true` : `/customers/${id}`;
    await apiClient.delete(url);
  }
};
