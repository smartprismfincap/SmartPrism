/**
 * Extracts a clean, user-friendly error message from any error shape.
 * Priority: API response message → axios network error → generic fallback.
 */
export function extractErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!error) return fallback;

  // Axios response with JSON body
  const axiosData = (error as any)?.response?.data;
  if (axiosData?.message && typeof axiosData.message === 'string') {
    return axiosData.message;
  }

  // Native Error / Axios network error
  const msg = (error as any)?.message;
  if (msg && typeof msg === 'string') {
    // Strip axios boilerplate
    if (msg.toLowerCase().includes('network') || msg.toLowerCase().includes('internet')) {
      return 'No internet connection. Please check your network and try again.';
    }
    if (msg.toLowerCase().includes('timeout')) {
      return 'The request timed out. Please try again.';
    }
    return msg;
  }

  return fallback;
}

/**
 * Extracts the server error code (e.g. "LOAN_NOT_FOUND") if present.
 */
export function extractErrorCode(error: unknown): string | null {
  return (error as any)?.response?.data?.code ?? null;
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  ACCOUNT_DELETED:
    'Your app account was deleted. Use Login with OTP to set up the app again.',
  ACCOUNT_DISABLED:
    'Your app account is not active. If you deleted your account, use Login with OTP to register again. Otherwise, please contact support.',
  ACCOUNT_NOT_FOUND: 'No account found for this mobile number.',
  ACCOUNT_LOCKED: 'Account is locked due to too many failed attempts. Please try again later.',
  INVALID_MPIN: 'Incorrect MPIN. Please try again.',
  ALREADY_REGISTERED: 'An account already exists for this mobile number.',
};

/**
 * User-facing auth error text with friendly overrides for known API codes.
 */
export function resolveAuthErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const code = extractErrorCode(error);
  if (code && AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }

  return extractErrorMessage(error, fallback);
}

/** Whether the app should offer OTP re-registration as recovery. */
export function shouldOfferOtpRecovery(error: unknown): boolean {
  const code = extractErrorCode(error);
  return code === 'ACCOUNT_DELETED' || code === 'ACCOUNT_DISABLED';
}
