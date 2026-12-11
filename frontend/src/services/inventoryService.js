import apiClient from '../api/client';

export const materialPurchaseService = {
  getAll: async (options = {}) => {
    const { limit = 200, offset = 0, materialId, partnerId, jobId } = options;
    const params = new URLSearchParams();
    params.set('limit', limit);
    params.set('offset', offset);
    if (materialId) params.set('materialId', materialId);
    if (partnerId) params.set('partnerId', partnerId);
    if (jobId) params.set('jobId', jobId);
    const response = await apiClient.get(`/material-purchases?${params.toString()}`);
    return response.data;
  },
  getById: async (id) => {
    const response = await apiClient.get(`/material-purchases/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await apiClient.post('/material-purchases', data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await apiClient.put(`/material-purchases/${id}`, data);
    return response.data;
  },
  delete: async (id) => {
    await apiClient.delete(`/material-purchases/${id}`);
  }
};

export const materialConsumptionService = {
  getAll: async (options = {}) => {
    const { limit = 200, offset = 0, materialId, jobId } = options;
    const params = new URLSearchParams();
    params.set('limit', limit);
    params.set('offset', offset);
    if (materialId) params.set('materialId', materialId);
    if (jobId) params.set('jobId', jobId);
    const response = await apiClient.get(`/material-consumption?${params.toString()}`);
    return response.data;
  },
  getByJob: async (jobId) => {
    const response = await apiClient.get(`/material-consumption/job/${jobId}`);
    return response.data;
  },
  create: async (data) => {
    const response = await apiClient.post('/material-consumption', data);
    return response.data;
  },
  delete: async (id) => {
    await apiClient.delete(`/material-consumption/${id}`);
  }
};

export const outsourcedTransactionService = {
  getAll: async (options = {}) => {
    const { limit = 200, offset = 0, partnerId, jobId, status } = options;
    const params = new URLSearchParams();
    params.set('limit', limit);
    params.set('offset', offset);
    if (partnerId) params.set('partnerId', partnerId);
    if (jobId) params.set('jobId', jobId);
    if (status) params.set('status', status);
    const response = await apiClient.get(`/outsourced-transactions?${params.toString()}`);
    return response.data;
  },
  getByJob: async (jobId) => {
    const response = await apiClient.get(`/outsourced-transactions/job/${jobId}`);
    return response.data;
  },
  create: async (data) => {
    const response = await apiClient.post('/outsourced-transactions', data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await apiClient.put(`/outsourced-transactions/${id}`, data);
    return response.data;
  },
  delete: async (id) => {
    await apiClient.delete(`/outsourced-transactions/${id}`);
  }
};

export const vendorPaymentService = {
  getAll: async (options = {}) => {
    const { limit = 200, offset = 0, partnerId } = options;
    const params = new URLSearchParams();
    params.set('limit', limit);
    params.set('offset', offset);
    if (partnerId) params.set('partnerId', partnerId);
    const response = await apiClient.get(`/vendor-payments?${params.toString()}`);
    return response.data;
  },
  create: async (data) => {
    const response = await apiClient.post('/vendor-payments', data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await apiClient.put(`/vendor-payments/${id}`, data);
    return response.data;
  },
  delete: async (id) => {
    await apiClient.delete(`/vendor-payments/${id}`);
  }
};

export const getVendorLedger = async (startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const response = await apiClient.get(`/reports/vendor-ledger?${params.toString()}`);
  return response.data;
};

export const getJobCosting = async (jobId) => {
  const response = await apiClient.get(`/reports/job-costing/${jobId}`);
  return response.data;
};

export default {
  materialPurchaseService,
  materialConsumptionService,
  outsourcedTransactionService,
  vendorPaymentService,
  getVendorLedger,
  getJobCosting
};
