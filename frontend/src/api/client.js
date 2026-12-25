import axios from 'axios';
import { clearAuthSession, getStoredToken } from '../utils/auth';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const BACKEND_ORIGIN = API_URL.replace(/\/api\/?$/, '');

const apiClient = axios.create({
  baseURL: API_URL
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/password');

    if (status === 401 && !isAuthAttempt) {
      clearAuthSession();
      const { pathname } = window.location;
      if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
        window.location.href = '/admin/login';
      } else if (pathname.startsWith('/my-applications')) {
        window.location.href = '/login?redirect=/my-applications';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
