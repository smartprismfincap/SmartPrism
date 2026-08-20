import { create } from 'zustand';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, DEVICE_ID_KEY } from '../api/client';
import { storageGet, storageRemove, storageSet } from '../utils/storage';

const USER_KEY = 'spf_user';
export const REGISTERED_MOBILE_KEY = 'spf_registered_mobile';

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
  if (token.startsWith('stub.')) return false; // stub tokens never expire
  const exp = parseJwtExp(token);
  if (exp === null) return true;
  return Date.now() / 1000 >= exp - 30; // 30-second buffer
}

// ─── Device ID — generated once, persisted forever ──────────────────────────
async function getOrCreateDeviceId(): Promise<string> {
  let id = await storageGet(DEVICE_ID_KEY);
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    await storageSet(DEVICE_ID_KEY, id);
  }
  return id;
}

// ─── State ───────────────────────────────────────────────────────────────────
export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  pan: string;
  aadhaar: string;
}

export interface VerifyLoan {
  application_code: string;
  loan_no: string;
  loan_type: string;
  amount_requested: number;
  sanction_amount: number;
  interest_rate: number;
  loan_term: number;
  emi_amount: number;
  loan_account_no: string;
  application_date: string;
}

interface AuthState {
  accessToken:   string | null;
  refreshToken:  string | null;
  deviceId:      string | null;
  customerName:  string | null;
  roleCode:      string | null;
  registeredMobile: string | null;
  isAuthenticated: boolean;
  sessionIdleMinutes: number;
  customer: CustomerInfo | null;
  verifyLoans: VerifyLoan[];

  login: (
    tokens: { access_token: string; refresh_token: string },
    customerName: string,
    roleCode: string,
    mobile?: string,
    customer?: CustomerInfo,
    loans?: VerifyLoan[]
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
  registeredMobile:   null,
  isAuthenticated:    false,
  sessionIdleMinutes: 10,
  customer:           null,
  verifyLoans:        [],

  // ── login ─────────────────────────────────────────────────────────────────
  login: async (tokens, customerName, roleCode, mobile, customer, loans) => {
    await storageSet(ACCESS_TOKEN_KEY,  tokens.access_token);
    await storageSet(REFRESH_TOKEN_KEY, tokens.refresh_token);
    await storageSet(USER_KEY, JSON.stringify({ customerName, roleCode }));
    if (mobile) await storageSet(REGISTERED_MOBILE_KEY, mobile);

    const deviceId = await getOrCreateDeviceId();

    set({
      accessToken:     tokens.access_token,
      refreshToken:    tokens.refresh_token,
      deviceId,
      customerName,
      roleCode,
      registeredMobile: mobile ?? get().registeredMobile,
      isAuthenticated: true,
      customer:        customer ?? null,
      verifyLoans:     loans ?? [],
    });
  },

  // ── refreshTokens ─────────────────────────────────────────────────────────
  refreshTokens: async (newAccessToken) => {
    await storageSet(ACCESS_TOKEN_KEY, newAccessToken);
    set({ accessToken: newAccessToken });
  },

  // ── logout ────────────────────────────────────────────────────────────────
  logout: async () => {
    await storageRemove(ACCESS_TOKEN_KEY);
    await storageRemove(REFRESH_TOKEN_KEY);
    await storageRemove(USER_KEY);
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
    const [accessToken, refreshToken, userJson, deviceId, registeredMobile] = await Promise.all([
      storageGet(ACCESS_TOKEN_KEY),
      storageGet(REFRESH_TOKEN_KEY),
      storageGet(USER_KEY),
      getOrCreateDeviceId(),
      storageGet(REGISTERED_MOBILE_KEY),
    ]);

    set({ registeredMobile: registeredMobile ?? null, deviceId });

    if (!accessToken || !refreshToken) return;

    const user = userJson ? JSON.parse(userJson) : {};

    if (!isTokenExpired(accessToken)) {
      set({
        accessToken,
        refreshToken,
        deviceId,
        customerName:    user.customerName ?? null,
        roleCode:        user.roleCode ?? null,
        registeredMobile: registeredMobile ?? null,
        isAuthenticated: true,
      });
      return;
    }

    try {
      const { default: axios } = await import('axios');
      const { API_BASE_URL } = await import('../constants/apiConfig');
      const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh`, {
        refresh_token: refreshToken,
        device_id: deviceId,
      });

      const newAccess: string = data.data.access_token;
      await storageSet(ACCESS_TOKEN_KEY, newAccess);

      set({
        accessToken:     newAccess,
        refreshToken,
        deviceId,
        customerName:    user.customerName ?? null,
        roleCode:        user.roleCode ?? null,
        registeredMobile: registeredMobile ?? null,
        isAuthenticated: true,
      });
    } catch {
      await storageRemove(ACCESS_TOKEN_KEY);
      await storageRemove(REFRESH_TOKEN_KEY);
      await storageRemove(USER_KEY);
    }
  },

  setSessionIdleMinutes: (minutes) => set({ sessionIdleMinutes: minutes }),
}));
