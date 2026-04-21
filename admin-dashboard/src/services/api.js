import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
  }
);

// Incidents API
export const incidentsApi = {
  getAll: (filters = {}) => apiClient.get('/incidents', { params: filters }),
  getById: (id) => apiClient.get(`/incidents/${id}`),
  create: (data) => apiClient.post('/incidents', data),
  flag: (id, reason) => apiClient.patch(`/incidents/${id}/flag`, { flagged_reason: reason }),
};

// Complaints API
export const complaintsApi = {
  getAll: () => apiClient.get('/complaints'),
  getAllAdmin: () => apiClient.get('/complaints/admin'),
  getById: (id) => apiClient.get(`/complaints/${id}`),
  getEvidenceSignedUrl: (id, index) => apiClient.get(`/complaints/${id}/evidence/${index}`),
  updateStatus: (id, status, findings) =>
    apiClient.patch(`/complaints/${id}/status`, { status, findings }),
  verifyEvidence: (id, index, verifiedStatus, reason) =>
    apiClient.patch(`/complaints/${id}/verify-evidence/${index}`, {
      verified_status: verifiedStatus,
      reason,
    }),
  reverifyEvidence: (id, index) => apiClient.post(`/complaints/${id}/reverify-evidence/${index}`),
};

// Dashcam recordings API
export const recordingsApi = {
  getAll: (filters = {}) => apiClient.get('/recordings', { params: filters }),
  upload: ({ file, recordedAt, notes, incidentId, status }) => {
    const formData = new FormData();
    formData.append('recording', file);
    formData.append('recorded_at', recordedAt);
    if (notes) formData.append('notes', notes);
    if (incidentId) formData.append('incident_id', incidentId);
    if (status) formData.append('status', status);

    return apiClient.post('/recordings/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getSignedUrl: (id) => apiClient.get(`/recordings/${id}/signed-url`),
  update: (id, payload) => apiClient.patch(`/recordings/${id}`, payload),
  archive: (id) => apiClient.delete(`/recordings/${id}`),
};

// Near-live streaming API
export const streamingApi = {
  list: (params = {}) => apiClient.get('/streaming', { params }),
  getById: (id) => apiClient.get(`/streaming/${id}`),
  init: ({ incidentId, deviceId, notes } = {}) => apiClient.post('/streaming/init', {
    incident_id: incidentId || null,
    device_id: deviceId || null,
    notes: notes || null,
  }),
  heartbeat: (id) => apiClient.post(`/streaming/${id}/heartbeat`),
  getManifestText: (id) =>
    apiClient.get(`/streaming/${id}/manifest`, {
      responseType: 'text',
      transformResponse: [(value) => value],
    }),
  finalize: (id) => apiClient.post(`/streaming/${id}/finalize`),
};

// Users API
export const usersApi = {
  getAll: () => apiClient.get('/users'),
  getById: (id) => apiClient.get(`/users/${id}`),
  create: (data) => apiClient.post('/users', data),
  update: (id, data) => apiClient.patch(`/users/${id}`, data),
  delete: (id) => apiClient.delete(`/users/${id}`),
};

// Auth API
export const authApi = {
  login: (email, password) => apiClient.post('/auth/login', { email, password }),
  logout: () => apiClient.post('/auth/logout'),
};
