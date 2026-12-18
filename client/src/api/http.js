import axios from 'axios';
import { USE_MOCKS } from '../config';
import { toApiError } from './errors';

const TOKEN_KEY = 'cartpool.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const http = axios.create({ baseURL: '/api', timeout: 10000 });

if (USE_MOCKS) {
  // Loaded lazily so the mock never ships in a normal build path.
  const { mockAdapter } = await import('../mocks/adapter.js');
  http.defaults.adapter = mockAdapter;
}

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

const PUBLIC_AUTH = ['/auth/login', '/auth/register'];

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error);
    const url = error?.config?.url || '';
    // A 401 on a protected route ends the session. Login failures stay inline.
    if (apiError.status === 401 && !PUBLIC_AUTH.some((p) => url.startsWith(p))) {
      tokenStore.clear();
      onUnauthorized?.(apiError);
    }
    return Promise.reject(apiError);
  },
);
