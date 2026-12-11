import apiClient from '../api/client';

const makeCrudService = (resource, hasActive = false) => ({
  getAll: async (options = {}) => {
    const { limit = 200, offset = 0 } = options;
    const response = await apiClient.get(`/${resource}?limit=${limit}&offset=${offset}`);
    return response.data;
  },
  ...(hasActive
    ? {
        getActive: async () => {
          const response = await apiClient.get(`/${resource}/active`);
          return response.data;
        }
      }
    : {}),
  getById: async (id) => {
    const response = await apiClient.get(`/${resource}/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await apiClient.post(`/${resource}`, data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await apiClient.put(`/${resource}/${id}`, data);
    return response.data;
  },
  delete: async (id) => {
    await apiClient.delete(`/${resource}/${id}`);
  }
});

export const machineService = makeCrudService('machines', true);
export const operatorService = makeCrudService('operators', true);
export const operationService = makeCrudService('operations', true);
export const dieService = makeCrudService('dies', true);
export const partnerService = makeCrudService('partners');
export const materialService = makeCrudService('materials');

export const getLowStockMaterials = async () => {
  const response = await apiClient.get('/materials/low-stock');
  return response.data;
};

export default {
  machineService,
  operatorService,
  operationService,
  dieService,
  partnerService,
  materialService,
  getLowStockMaterials
};
