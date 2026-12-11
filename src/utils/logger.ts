/**
 * Lightweight app logger.
 *
 * Outputs to console in all builds.
 * Replace the body of each function with a remote analytics/crash
 * SDK (e.g. Firebase Analytics, Sentry) when ready for production.
 *
 * Usage:
 *   logScreen('DashboardScreen');
 *   logAction('PAY_QR_INITIATED', { applicationCode });
 *   logError(error, 'PayQRScreen');
 */

const TAG = '[SPF]';

/** Log a screen view. Call inside useEffect on mount. */
export function logScreen(screenName: string): void {
  console.log(`${TAG} SCREEN  ${screenName}`);
  // TODO: analytics().logScreenView({ screen_name: screenName });
}

/** Log a user-initiated action with optional metadata. */
export function logAction(action: string, params?: Record<string, unknown>): void {
  if (params && Object.keys(params).length > 0) {
    console.log(`${TAG} ACTION  ${action}`, params);
  } else {
    console.log(`${TAG} ACTION  ${action}`);
  }
  // TODO: analytics().logEvent(action, params);
}

/** Log an error with context. Does NOT expose sensitive data. */
export function logError(error: unknown, context: string): void {
  const status  = (error as any)?.response?.status ?? 'NO_RESPONSE';
  const code    = (error as any)?.response?.data?.code ?? '';
  const message = (error as any)?.message ?? String(error);
  console.error(`${TAG} ERROR   [${context}] status=${status} code=${code} msg=${message}`);
  // TODO: crashlytics().recordError(error as Error);
}
