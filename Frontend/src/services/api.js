import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// Token held strictly in JS memory (never localStorage/sessionStorage)
let memoryToken = null;
let onUnauthorizedHandler = null;

export function setAuthToken(token) {
  memoryToken = token || null;
}

export function getAuthToken() {
  return memoryToken;
}

export function setOnUnauthorized(handler) {
  onUnauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (memoryToken) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please check your connection.'
        : error.message === 'Network Error'
        ? 'Unable to reach the backend server. Please verify the API connection.'
        : 'An unexpected server error occurred.');
    return Promise.reject({
      ...error,
      friendlyMessage: message,
      data: error.response?.data?.data,
      code: error.response?.data?.code || error.code,
      status: error.response?.status,
    });
  }
);

export default api;
