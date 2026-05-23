import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

export const authAPI = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  register: (data) => api.post('/api/auth/register', data),
  me: () => api.get('/api/auth/me'),
  listUsers: () => api.get('/api/auth/users'),
  updateUser: (id, data) => api.put(`/api/auth/users/${id}`, data),
};

export const clienteAPI = {
  list: (search) => api.get('/api/clientes', { params: { search } }),
  create: (data) => api.post('/api/clientes', data),
  update: (id, data) => api.put(`/api/clientes/${id}`, data),
  delete: (id) => api.delete(`/api/clientes/${id}`),
};

export const chamadoAPI = {
  list: (params) => api.get('/api/chamados', { params }),
  create: (data) => api.post('/api/chamados', data),
  update: (id, data) => api.put(`/api/chamados/${id}`, data),
  getById: (id) => api.get(`/api/chamados/${id}`),
  delete: (id) => api.delete(`/api/chamados/${id}`),
  dashboard: () => api.get('/api/chamados/dashboard'),
  exportarWhatsApp: (id, numero) => api.post(`/api/chamados/${id}/whatsapp`, { numero }),
};

export const configAPI = {
  get: () => api.get('/api/config'),
  update: (data) => api.put('/api/config', data),
  botStatus: () => api.get('/api/config/bot/status'),
  toggleBot: (enabled) => api.post('/api/config/bot/toggle', { enabled }),
  botLogs: () => api.get('/api/config/bot/logs'),
};