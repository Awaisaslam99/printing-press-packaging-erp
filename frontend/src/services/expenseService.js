import apiClient from '../api/client';

// Retry function for 429 errors
const retryRequest = async (requestFn, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await requestFn();
      return response;
    } catch (error) {
      // If it's not a 429 error or we've exhausted retries, throw error
      if (error.response?.status !== 429 || i === maxRetries - 1) {
        throw error;
      }
      
      // Wait before retrying (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
      console.log(`Retrying request (attempt ${i + 1}/${maxRetries})...`);
    }
  }
};

const expenseService = {
  // Get all expenses with pagination
  getAllExpenses: async (url = '/expenses', params = {}, config = {}) => {
    try {
      const response = await retryRequest(() => apiClient.get(url, { params, ...config }));
      const headerTotalCount = response.headers?.['x-total-count'] ?? response.headers?.['X-Total-Count'];
      let payload = response.data;

      if (typeof payload === 'string' && /<html|<!doctype html/i.test(payload)) {
        throw new Error('API returned HTML instead of JSON. Check VITE_API_URL / proxy and confirm backend is reachable at /api.');
      }

      if (payload && typeof payload === 'object' && !Array.isArray(payload) && Array.isArray(payload.data)) {
        payload = payload.data;
      }

      const data = Array.isArray(payload) ? payload : [];
      const totalCount = Number(headerTotalCount) || data.length;

      return { data, totalCount };
    } catch (error) {
      console.error('Error fetching expenses:', error);
      throw error;
    }
  },

  // Get expense by ID
  getExpenseById: async (id) => {
    try {
      const response = await apiClient.get(`/expenses/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching expense:', error);
      throw error;
    }
  },

  // Create new expense
  createExpense: async (expenseData) => {
    try {
      const response = await apiClient.post('/expenses', expenseData);
      return response.data;
    } catch (error) {
      console.error('Error creating expense:', error);
      throw error;
    }
  },

  // Update expense
  updateExpense: async (id, expenseData) => {
    try {
      const response = await apiClient.put(`/expenses/${id}`, expenseData);
      return response.data;
    } catch (error) {
      console.error('Error updating expense:', error);
      throw error;
    }
  },

  // Delete expense
  deleteExpense: async (id) => {
    try {
      const response = await apiClient.delete(`/expenses/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting expense:', error);
      throw error;
    }
  },

  // Update expense status
  updateExpenseStatus: async (id, status) => {
    try {
      const response = await apiClient.patch(`/expenses/${id}/status`, { status });
      return response.data;
    } catch (error) {
      console.error('Error updating expense status:', error);
      throw error;
    }
  },

  // Get expense statistics
  getExpenseStats: async () => {
    try {
      const response = await retryRequest(() => apiClient.get('/expenses/stats'));
      return response.data?.data ?? response.data;
    } catch (error) {
      console.error('Error fetching expense stats:', error);
      throw error;
    }
  }
};

export default expenseService;
