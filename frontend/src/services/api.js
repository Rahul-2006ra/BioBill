import axios from 'axios'

export function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
  if (!raw) return '/api'
  return raw.endsWith('/api') ? raw : `${raw}/api`
}

// ─── Axios instance ──────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ─── Request interceptor ─────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('bolbill_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ─── Response interceptor ────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  },
)

// ─── Bills API ───────────────────────────────────────────────────────────────
export const billsApi = {
  getAll: (params) => api.get('/bills', { params }),
  getById: (id) => api.get(`/bills/${id}`),
  create: (data) => api.post('/bills', data),
  update: (id, data) => api.put(`/bills/${id}`, data),
  delete: (id) => api.delete(`/bills/${id}`),
  markPaid: (id) => api.patch(`/bills/${id}/status`, { status: 'paid' }),
  updateStatus: (id, status) => api.patch(`/bills/${id}/status`, { status }),
  pay: (id, data) => api.post(`/bills/${id}/pay`, data),
}

// ─── Expenses API ────────────────────────────────────────────────────────────
export const expensesApi = {
  getAll: (params) => api.get('/expenses', { params }),
  getById: (id) => api.get(`/expenses/${id}`),
  create: (data) => api.post('/expenses', data),
  update: (id, data) => api.put(`/expenses/${id}`, data),
  delete: (id) => api.delete(`/expenses/${id}`),
  getSummary: () => api.get('/expenses/summary'),
}

// ─── Reminders API ───────────────────────────────────────────────────────────
export const remindersApi = {
  getAll: (params) => api.get('/reminders', { params }),
  getById: (id) => api.get(`/reminders/${id}`),
  create: (data) => api.post('/reminders', data),
  update: (id, data) => api.put(`/reminders/${id}`, data),
  delete: (id) => api.delete(`/reminders/${id}`),
  toggle: (id) => api.patch(`/reminders/${id}/toggle`),
}

// ─── Payments API ────────────────────────────────────────────────────────────
export const paymentsApi = {
  getAll: (params) => api.get('/payments', { params }),
  exportCsv: () => api.get('/payments/export', { responseType: 'blob' }),
}

// ─── Voice API ───────────────────────────────────────────────────────────────
export const voiceApi = {
  processCommand: (data) => api.post('/voice/process', data),
  transcribe: (data) => api.post('/voice/transcribe', data, { timeout: 35000 }),
  getLanguages: () => api.get('/voice/languages'),
  getHealth: () => api.get('/voice/health'),
}

// ─── Dashboard API ───────────────────────────────────────────────────────────
export const dashboardApi = {
  getSummary: () => api.get('/dashboard/summary'),
  getRecentTransactions: () => api.get('/dashboard/transactions'),
  getMonthlyStats: (params) => api.get('/dashboard/monthly-stats', { params }),
  getUpcomingReminders: () => api.get('/dashboard/upcoming-reminders'),
}

// ─── Preferences API ─────────────────────────────────────────────────────────
export const preferencesApi = {
  get: () => api.get('/preferences'),
  update: (data) => api.put('/preferences', data),
}

// ─── System API ──────────────────────────────────────────────────────────────
export const systemApi = {
  getHealth: async () => {
    try {
      return await api.get('/health')
    } catch {
      return api.get('/dashboard/summary')
    }
  },
}

export default api
