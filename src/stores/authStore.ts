import { create } from 'zustand';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, DEVICE_ID_KEY } from '../api/client';
import { storageGet, storageRemove, storageSet } from '../utils/storage';
import { logBiometricServer } from '../utils/biometricServerLog';

const USER_KEY = 'spf_user';
export const REGISTERED_MOBILE_KEY  = 'spf_registered_mobile';
export const BIOMETRIC_OPTED_IN_KEY = 'spf_biometric_opted_in';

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
  customer_code?:    string;
  customer_name?:    string;
  emi_start_date?:   string | null;
  emi_end_date?:     string | null;
  remaining_emis?:   number;
  overdue_count?:    number;
  next_emi_date?:    string | null;
  loan_type_label?:  string;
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
  biometricOptedIn: boolean;

  login: (
    tokens: { access_token: string; refresh_token: string },
    customerName: string,
    roleCode: string,
    mobile?: string,
    customer?: CustomerInfo,
    loans?: VerifyLoan[]
  ) => Promise<void>;

  refreshTokens: (newAccessToken: string) => Promise<void>;

  /** Full logout — revokes tokens, clears all local state. */
  logout: () => Promise<void>;

  /**
   * Soft logout used by idle timer.
   * Clears the in-memory access token and marks session as unauthenticated,
   * but keeps the refresh token in AsyncStorage so biometric re-auth can use it.
   */
  softLogout: () => Promise<void>;

  /**
   * Silent login using the stored refresh token (called after biometric passes).
   * Returns true on success, false if the refresh token is expired/revoked.
   */
  biometricLogin: () => Promise<boolean>;

  /** Persist the user's choice to enable/disable biometric login on this device. */
  setBiometricOptedIn: (val: boolean) => Promise<void>;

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
  biometricOptedIn:   false,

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
    // Note: we deliberately keep BIOMETRIC_OPTED_IN_KEY and REGISTERED_MOBILE_KEY
    // so the next launch can offer biometric re-auth with the mobile pre-filled.
    set({
      accessToken:     null,
      refreshToken:    null,
      customerName:    null,
      roleCode:        null,
      registeredMobile: null,
      isAuthenticated: false,
    });
  },

  // ── softLogout (idle timer) ───────────────────────────────────────────────
  softLogout: async () => {
    // Only clear the access token from storage; keep the refresh token so that
    // biometric re-auth can exchange it for a new access token without MPIN.
    await storageRemove(ACCESS_TOKEN_KEY);
    set({
      accessToken:     null,
      isAuthenticated: false,
    });
  },

  // ── biometricLogin ────────────────────────────────────────────────────────
  biometricLogin: async () => {
    const { refreshToken: storedRefresh, deviceId } = get();

    // Refresh token may still be in AsyncStorage even if cleared from memory
    const refresh = storedRefresh ?? (await storageGet(REFRESH_TOKEN_KEY));
    const did     = deviceId      ?? (await storageGet(DEVICE_ID_KEY));

    if (!refresh || !did) {
      void logBiometricServer(
        'token_refresh',
        'FAIL',
        !refresh ? 'missing_refresh_token' : 'missing_device_id',
        did,
      );
      return false;
    }

    try {
      void logBiometricServer('token_refresh', 'START', undefined, did);
      const { default: axios } = await import('axios');
      const { API_BASE_URL }   = await import('../constants/apiConfig');
      const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh`, {
        refresh_token: refresh,
        device_id:     did,
        flow:          'biometric',
      });

      const newAccess: string = data.data.access_token;
      await storageSet(ACCESS_TOKEN_KEY, newAccess);

      set({
        accessToken:     newAccess,
        refreshToken:    refresh,
        isAuthenticated: true,
      });
      void logBiometricServer('token_refresh', 'OK', undefined, did);
      return true;
    } catch (e) {
      const status = (e as { response?: { status?: number; data?: { code?: string } } })?.response?.status;
      const code   = (e as { response?: { data?: { code?: string } } })?.response?.data?.code;
      void logBiometricServer(
        'token_refresh',
        'FAIL',
        `http=${status ?? 'none'} code=${code ?? 'none'}`,
        did,
      );
      // Refresh token expired / revoked — clear stale tokens
      await storageRemove(ACCESS_TOKEN_KEY);
      await storageRemove(REFRESH_TOKEN_KEY);
      set({ accessToken: null, refreshToken: null });
      return false;
    }
  },

  // ── setBiometricOptedIn ───────────────────────────────────────────────────
  setBiometricOptedIn: async (val: boolean) => {
    if (val) {
      await storageSet(BIOMETRIC_OPTED_IN_KEY, 'true');
    } else {
      await storageRemove(BIOMETRIC_OPTED_IN_KEY);
    }
    set({ biometricOptedIn: val });
  },

  // ── loadStoredSession ─────────────────────────────────────────────────────
  loadStoredSession: async () => {
    const [accessToken, refreshToken, userJson, deviceId, registeredMobile, biometricRaw] =
      await Promise.all([
        storageGet(ACCESS_TOKEN_KEY),
        storageGet(REFRESH_TOKEN_KEY),
        storageGet(USER_KEY),
        getOrCreateDeviceId(),
        storageGet(REGISTERED_MOBILE_KEY),
        storageGet(BIOMETRIC_OPTED_IN_KEY),
      ]);

    const biometricOptedIn = biometricRaw === 'true';
    set({ registeredMobile: registeredMobile ?? null, deviceId, biometricOptedIn });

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
