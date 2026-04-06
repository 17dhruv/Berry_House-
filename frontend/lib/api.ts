import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/api/v1/auth/login', { email, password }),
  logout: () => api.post('/api/v1/auth/logout'),
  refresh: () => api.post('/api/v1/auth/refresh'),
};

export const ordersApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/v1/orders', { params }),
  create: (data: unknown) => api.post('/api/v1/orders', data),
  get: (id: string) => api.get(`/api/v1/orders/${id}`),
  update: (id: string, data: unknown) => api.patch(`/api/v1/orders/${id}`, data),
  delete: (id: string) => api.delete(`/api/v1/orders/${id}`),
};

export const tasksApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/v1/tasks', { params }),
  create: (data: unknown) => api.post('/api/v1/tasks', data),
  get: (id: string) => api.get(`/api/v1/tasks/${id}`),
  update: (id: string, data: unknown) => api.patch(`/api/v1/tasks/${id}`, data),
  complete: (id: string) => api.post(`/api/v1/tasks/${id}/complete`),
};

export const workersApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/v1/workers', { params }),
  create: (data: unknown) => api.post('/api/v1/workers', data),
  get: (id: string) => api.get(`/api/v1/workers/${id}`),
  update: (id: string, data: unknown) => api.patch(`/api/v1/workers/${id}`, data),
};

export const optimizationApi = {
  run: (tenantId: string = 'tenant-1') =>
    axios.post('http://localhost:8000/api/v1/optimize', {
      tenantId,
      strategy: 'balanced',
      useAI: false,
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': 'wos-ai-sk-wos-ai-service-key-2024-drizzy',
      },
    }),
  getStatus: (runId: string) =>
    axios.get(`http://localhost:8000/api/v1/optimize/${runId}/status`, {
      headers: {
        'X-API-Key': 'wos-ai-sk-wos-ai-service-key-2024-drizzy',
      },
    }),
};

export const inventoryApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/v1/inventory', { params }),
  sync: () => api.post('/api/v1/inventory/sync'),
  getLocations: (params?: Record<string, unknown>) =>
    api.get('/api/v1/inventory/locations', { params }),
};

export const analyticsApi = {
  getDashboard: () => api.get('/api/v1/analytics/dashboard'),
  getThroughput: (params?: Record<string, unknown>) =>
    api.get('/api/v1/analytics/throughput', { params }),
  getWorkerEfficiency: (params?: Record<string, unknown>) =>
    api.get('/api/v1/analytics/worker-efficiency', { params }),
  getPickAccuracy: (params?: Record<string, unknown>) =>
    api.get('/api/v1/analytics/pick-accuracy', { params }),
};
