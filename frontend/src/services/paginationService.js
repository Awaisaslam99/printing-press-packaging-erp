import apiClient from '../api/client';

class PaginationService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
  }

  // Generate cache key
  getCacheKey(endpoint, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {});
    
    return `${endpoint}:${JSON.stringify(sortedParams)}`;
  }

  // Get cached data or fetch new data
  async getCachedData(endpoint, fetchFunction, params = {}) {
    const cacheKey = this.getCacheKey(endpoint, params);
    const cached = this.cache.get(cacheKey);
    
    // Return cached data if still valid
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }

    // Fetch new data
    try {
      const data = await fetchFunction(params);
      
      // Cache the result
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error) {
      // Clear cache on error
      this.cache.delete(cacheKey);
      throw error;
    }
  }

  // Clear cache for specific endpoint
  clearCache(endpoint) {
    if (endpoint) {
      // Clear specific endpoint cache
      for (const [key] of this.cache.keys()) {
        if (key.startsWith(endpoint + ':')) {
          this.cache.delete(key);
        }
      }
    } else {
      // Clear all cache
      this.cache.clear();
    }
  }

  // Calculate pagination parameters
  getPaginationParams(page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    return {
      limit: pageSize,
      offset: offset,
      page
    };
  }

  // Calculate total pages
  getTotalPages(totalRecords, pageSize) {
    return Math.ceil(totalRecords / pageSize);
  }

  // Enhanced API call with pagination and caching
  async paginatedCall(endpoint, fetchFunction, page = 1, pageSize = 20, additionalParams = {}) {
    const paginationParams = this.getPaginationParams(page, pageSize);
    const allParams = { ...paginationParams, ...additionalParams };
    
    return this.getCachedData(endpoint, fetchFunction, allParams);
  }
}

// Create singleton instance
const paginationService = new PaginationService();

export default paginationService;
