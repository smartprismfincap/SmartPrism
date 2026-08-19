import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, DEVICE_ID_KEY } from '../api/client';

const USER_KEY         = 'spf_user';

// ─── JWT exp parser (no verification — token came from our trusted API) ─────
function parseJwtExp(token: string): number | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(
      decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join('')
      )
    );
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const exp = parseJwtExp(token);
  if (exp === null) return true;
  return Date.now() / 1000 >= exp - 30; // 30-second buffer
}

// ─── Device ID — generated once, persisted forever ──────────────────────────
async function getOrCreateDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    await SecureStore.setItemAsync(DEVICE_ID_KEY, id);
  }
  return id;
}

// ─── State ───────────────────────────────────────────────────────────────────
interface AuthState {
  accessToken:   string | null;
  refreshToken:  string | null;
  deviceId:      string | null;
  customerName:  string | null;
  roleCode:      string | null;
  isAuthenticated: boolean;
  sessionIdleMinutes: number;

  login: (
    tokens: { access_token: string; refresh_token: string },
    customerName: string,
    roleCode: string
  ) => Promise<void>;

  refreshTokens: (newAccessToken: string) => Promise<void>;

  logout: () => Promise<void>;

  loadStoredSession: () => Promise<void>;

  setSessionIdleMinutes: (minutes: number) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken:        null,
  refreshToken:       null,
  deviceId:           null,
  customerName:       null,
  roleCode:           null,
  isAuthenticated:    false,
  sessionIdleMinutes: 10,

  // ── login ─────────────────────────────────────────────────────────────────
  login: async (tokens, customerName, roleCode) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY,  tokens.access_token);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refresh_token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify({ customerName, roleCode }));

    const deviceId = await getOrCreateDeviceId();

    set({
      accessToken:     tokens.access_token,
      refreshToken:    tokens.refresh_token,
      deviceId,
      customerName,
      roleCode,
      isAuthenticated: true,
    });
  },

  // ── refreshTokens ─────────────────────────────────────────────────────────
  refreshTokens: async (newAccessToken) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, newAccessToken);
    set({ accessToken: newAccessToken });
  },

  // ── logout ────────────────────────────────────────────────────────────────
  logout: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    set({
      accessToken:     null,
      refreshToken:    null,
      customerName:    null,
      roleCode:        null,
      isAuthenticated: false,
    });
  },

  // ── loadStoredSession ─────────────────────────────────────────────────────
  loadStoredSession: async () => {
    const [accessToken, refreshToken, userJson, deviceId] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.getItemAsync(USER_KEY),
      getOrCreateDeviceId(),
    ]);

    if (!accessToken || !refreshToken) return;

    const user = userJson ? JSON.parse(userJson) : {};

    if (!isTokenExpired(accessToken)) {
      // Access token still valid — restore session immediately
      set({
        accessToken,
        refreshToken,
        deviceId,
        customerName:    user.customerName ?? null,
        roleCode:        user.roleCode ?? null,
        isAuthenticated: true,
      });
      return;
    }

    // Access token expired — attempt silent refresh
    try {
      const { default: axios } = await import('axios');
      const { API_BASE_URL } = await import('../constants/apiConfig');
      const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh`, {
        refresh_token: refreshToken,
        device_id: deviceId,
      });

      const newAccess: string = data.data.access_token;
      await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, newAccess);

      set({
        accessToken:     newAccess,
        refreshToken,
        deviceId,
        customerName:    user.customerName ?? null,
        roleCode:        user.roleCode ?? null,
        isAuthenticated: true,
      });
    } catch {
      // Refresh failed — session fully expired, require re-login
      await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    }
  },

  setSessionIdleMinutes: (minutes) => set({ sessionIdleMinutes: minutes }),
}));
