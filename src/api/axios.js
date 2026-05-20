import axios from 'axios';

const BASE_URL = 'http://localhost:4000/api/v1';

// ─── Token Management ────────────────────────────────────────────────────────
let accessToken = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => { accessToken = token; };

export const getRefreshToken = () => localStorage.getItem('hr_refreshToken');
export const setRefreshToken = (token) => {
  if (token) localStorage.setItem('hr_refreshToken', token);
  else localStorage.removeItem('hr_refreshToken');
};

export const clearTokens = () => {
  accessToken = null;
  localStorage.removeItem('hr_refreshToken');
  localStorage.removeItem('hr_user');
};

// ─── Axios Instance ──────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request Interceptor ─────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response Interceptor (Token Refresh + Error Transform) ──────────────────
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token) => {
  failedQueue.forEach((prom) => {
    if (token) prom.resolve(token);
    else prom.reject(error);
  });
  failedQueue = [];
};

const AUTH_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
  '/auth/forgot-password',
  '/auth/reset-password',
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthEndpoint = AUTH_ENDPOINTS.some((ep) => originalRequest.url?.includes(ep));

    // Attempt silent token refresh on 401 (skip auth endpoints)
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = getRefreshToken();
        if (!refreshToken) throw new Error('No refresh token available');

        const { data } = await axios.post(`${BASE_URL}/auth/refresh-token`, { refreshToken });
        const newAccessToken = data.data.accessToken;

        setAccessToken(newAccessToken);
        setRefreshToken(data.data.refreshToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearTokens();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Transform error to have a readable message from the backend response
    const message = error.response?.data?.message || error.message || 'An error occurred';
    const apiError = new Error(message);
    apiError.status = error.response?.status;
    apiError.errors = error.response?.data?.errors;
    apiError.response = error.response;
    return Promise.reject(apiError);
  },
);

export default api;
