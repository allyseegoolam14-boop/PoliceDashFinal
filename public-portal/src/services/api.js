import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function formatApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const data = error?.response?.data || {};
  const requestId = data.requestId || null;
  const errorCode = data.errorCode || null;
  const details = data.details || null;
  const status = error?.response?.status || null;

  return {
    message: data.error || error?.message || fallbackMessage,
    requestId,
    errorCode,
    details,
    status,
  };
}

// Complaints API (Public)
export const complaintsApi = {
  submitComplaint: (data) => apiClient.post('/complaints', data),
  uploadEvidence: (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('evidence', file));

    return apiClient.post('/complaints/evidence', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  getComplaints: () => apiClient.get('/complaints'),
  getComplaintStatus: (id) => apiClient.get(`/complaints/${id}/status`),
  getComplaintDetails: (id) => apiClient.get(`/complaints/${id}`),
};
