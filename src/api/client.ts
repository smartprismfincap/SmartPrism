/**
 * ─── SSL / Certificate Pinning ───────────────────────────────────────────────
 * Phase 1 (current): The app relies on standard OS certificate validation
 * (trusted CA chain). This is acceptable for initial Play Store submission.
 *
 * Phase 2 hardening: Replace this Axios instance with `react-native-ssl-pinning`
 * (https://github.com/MaxToyberman/react-native-ssl-pinning) and pin the
 * server's leaf certificate SHA-256 fingerprint.
 * Example migration:
 *   import fetch from 'react-native-ssl-pinning';
 *   fetch(url, { method: 'POST', pkPinning: true, sslPinning: { certs: ['cert_sha256'] } })
 * ─────────────────────────────────────────────────────────────────────────────
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, TIMEOUT_MS } from '../constants/apiConfig';
import { logApiError } from '../utils/apiError';

export const ACCESS_TOKEN_KEY  = 'spf_access_token';
export const REFRESH_TOKEN_KEY = 'spf_refresh_token';
export const DEVICE_ID_KEY     = 'spf_device_id';

// ─── Minimal event emitter (breaks circular dep: store ↔ client) ───────────
type Listener = (...args: any[]) => void;
class AuthEventEmitter {
  private map: Record<string, Listener[]> = {};
  emit(event: string, ...args: any[]) { this.map[event]?.forEach((l) => l(...args)); }
  on(event: string, cb: Listener)  { this.map[event] = [...(this.map[event] ?? []), cb]; }
  off(event: string, cb: Listener) { this.map[event] = (this.map[event] ?? []).filter((l) => l !== cb); }
}
export const authEventEmitter = new AuthEventEmitter();

// ─── Axios instance ─────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor — read token from authStore (lazy to avoid circ dep)
api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // Lazy require avoids circular dependency between client ↔ authStore
  const { useAuthStore } = require('../stores/authStore') as typeof import('../stores/authStore');
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — 401 auto-refresh + network error ────────────────
let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

const drainQueue = (token: string | null) => {
  refreshQueue.forEach((cb) => cb(token));
  refreshQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    logApiError(error, 'api');
    // Network / no response
    if (!error.response) {
      return Promise.reject(
        new Error('No internet connection. Please check your network.')
      );
    }

    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response.status === 401 && !original?._retry) {
      original._retry = true;

      // Queue concurrent requests while refresh is in flight
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push((newToken) => {
            if (!newToken) { reject(error); return; }
            original.headers.Authorization = `Bearer ${newToken}`;
            resolve(api(original));
          });
        });
      }

      isRefreshing = true;
      try {
        const { useAuthStore } = require('../stores/authStore') as typeof import('../stores/authStore');
        const { refreshToken, deviceId, refreshTokens, logout } = useAuthStore.getState();

        if (!refreshToken) throw new Error('no_refresh_token');

        const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh`, {
          refresh_token: refreshToken,
          device_id: deviceId,
        });

        const newAccess: string = data.data.access_token;
        await refreshTokens(newAccess);

        drainQueue(newAccess);
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch {
        drainQueue(null);
        const { useAuthStore } = require('../stores/authStore') as typeof import('../stores/authStore');
        await useAuthStore.getState().logout();
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
