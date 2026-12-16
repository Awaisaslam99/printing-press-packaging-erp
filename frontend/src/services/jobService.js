import apiClient from '../api/client';

export const jobService = {
  getAll: async (options = {}) => {
    const { limit = 50, offset = 0, status = '', customerId = '', term = '', unbilled = false } = options;
    const params = new URLSearchParams();
    params.set('limit', limit);
    params.set('offset', offset);
    if (status) params.set('status', status);
    if (customerId) params.set('customerId', customerId);
    if (term) params.set('term', term);
    if (unbilled) params.set('unbilled', 'true');
    const response = await apiClient.get(`/jobs?${params.toString()}`);
    return response.data;
  },

  getById: async (id) => {
    const response = await apiClient.get(`/jobs/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await apiClient.post('/jobs', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await apiClient.put(`/jobs/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    await apiClient.delete(`/jobs/${id}`);
  },

  addOperation: async (jobId, data) => {
    const response = await apiClient.post(`/jobs/${jobId}/operations`, data);
    return response.data;
  },

  updateOperation: async (opId, data) => {
    const response = await apiClient.put(`/jobs/operations/${opId}`, data);
    return response.data;
  },

  deleteOperation: async (opId) => {
    await apiClient.delete(`/jobs/operations/${opId}`);
  }
};

export default jobService;
