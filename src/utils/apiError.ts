import { extractErrorCode } from './errorMessage';

type MaybeAxiosError = {
  message?: string;
  config?: { method?: string; url?: string; baseURL?: string };
  response?: { status?: number; data?: unknown };
};

/**
 * API error codes that are expected user-facing outcomes (not bugs).
 * These must not use console.error — that triggers the on-screen LogBox overlay.
 */
const QUIET_ERROR_CODES = new Set([
  'ACCOUNT_DELETED',
  'ACCOUNT_DISABLED',
  'ACCOUNT_NOT_FOUND',
  'ACCOUNT_LOCKED',
  'INVALID_MPIN',
  'ALREADY_REGISTERED',
  'INCOMPLETE_RESPONSE',
  'VALIDATION_ERROR',
  'MPIN_MISMATCH',
  'CUSTOMER_NOT_FOUND',
  'INVALID_OTP',
  'OTP_NOT_FOUND',
  'OTP_EXPIRED',
  'OTP_MAX_ATTEMPTS',
  'OTP_RATE_LIMITED',
  'TOKEN_EXPIRED',
  'UNAUTHORIZED',
]);

/** True when the API returned a handled/expected error the UI already shows. */
export function isQuietApiError(error: unknown): boolean {
  const code = extractErrorCode(error);
  if (code && QUIET_ERROR_CODES.has(code)) {
    return true;
  }

  const status = (error as MaybeAxiosError)?.response?.status;
  return status === 401;
}

/**
 * Logs API errors. Expected/handled errors are skipped (or dev-only warn)
 * so they do not trigger the React Native LogBox error overlay.
 */
export function logApiError(error: unknown, context: string): void {
  if (isQuietApiError(error)) {
    return;
  }

  const e       = error as MaybeAxiosError;
  const method  = (e?.config?.method ?? 'GET').toUpperCase();
  const baseURL = e?.config?.baseURL ?? '';
  const url     = e?.config?.url ?? '';
  const fullUrl = `${baseURL}${url}`;
  const status  = e?.response?.status ?? 'NO_RESPONSE';
  const data    = e?.response?.data ?? null;

  console.error(`[${context}] ${method} ${fullUrl} -> ${status}`);
  if (data !== null) console.error(`[${context}] response`, data);
  if (e?.message)    console.error(`[${context}] message`, e.message);
}
