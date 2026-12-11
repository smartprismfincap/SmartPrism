import { useEffect, useCallback } from 'react';
import * as Linking from 'expo-linking';
import { usePaymentStore, UpiCallbackParams } from '../stores/paymentStore';
import { navigate } from '../navigation/navigationRef';
import { submitCallback } from '../api/paymentApi';

/**
 * Parses `spfpay://` deep links (UPI intent callbacks) globally.
 *
 * UPI apps return links in the form:
 *   spfpay://callback?txnRef=ORDER123&txnId=UPI_TXN_ID&responseCode=00&Status=SUCCESS&application_code=APP001
 *
 * Standard UPI response codes:
 *   00  / 0   → SUCCESS
 *   ZM       → FAILURE (incorrect credentials)
 *   ZA       → DECLINED by user
 *   others   → FAILURE / PENDING
 */
function parseUpiLink(url: string): (UpiCallbackParams & { application_code?: string }) | null {
  try {
    if (!url.startsWith('spfpay://')) return null;

    // expo-linking parse handles custom schemes
    const parsed = Linking.parse(url);
    const p      = parsed.queryParams ?? {};

    return {
      txnRef:           String(p['txnRef']        ?? p['txnref']        ?? ''),
      txnId:            String(p['txnId']         ?? p['txnid']         ?? ''),
      responseCode:     String(p['responseCode']  ?? p['responsecode']  ?? ''),
      status:           String(p['Status']        ?? p['status']        ?? ''),
      application_code: String(p['application_code'] ?? ''),
    };
  } catch {
    return null;
  }
}

function isSuccess(responseCode: string, status: string): boolean {
  return responseCode === '00' || responseCode === '0' ||
    status.toUpperCase() === 'SUCCESS';
}

/**
 * Call once at the root level (App.tsx / RootNavigator).
 * Handles both cold-start deep links and links while app is running.
 */
export function useDeepLink() {
  const { handleUpiCallback } = usePaymentStore();

  const process = useCallback(async (url: string | null) => {
    if (!url) return;
    const params = parseUpiLink(url);
    if (!params) return;

    // Persist to store so PayQRScreen can observe it
    handleUpiCallback(params);

    // Attempt to send the callback to the backend
    if (params.application_code && params.txnId) {
      try {
        await submitCallback({
          application_code: params.application_code,
          txn_id:           params.txnId,
          txn_ref:          params.txnRef,
          response_code:    params.responseCode,
          status:           params.status,
        });
      } catch {
        // Best-effort — screen will still handle result via store
      }
    }

    // Navigate to the appropriate result screen
    if (isSuccess(params.responseCode, params.status)) {
      navigate('PaymentResult', {
        outcome:         'SUCCESS',
        txnId:           params.txnId,
        applicationCode: params.application_code,
        responseCode:    params.responseCode,
      });
    } else {
      navigate('PaymentResult', {
        outcome:         'FAILED',
        txnId:           params.txnId,
        applicationCode: params.application_code,
        responseCode:    params.responseCode,
      });
    }
  }, [handleUpiCallback]);

  useEffect(() => {
    // Cold-start link (app was not running when the UPI app called back)
    Linking.getInitialURL().then(process);

    // Link while app is running
    const sub = Linking.addEventListener('url', ({ url }) => process(url));
    return () => sub.remove();
  }, [process]);
}

/**
 * Screen-level hook for PayQRScreen — watch the store for a pending callback.
 * Pass `onResult` to handle the result locally without requiring navigation.
 */
export function useDeepLinkResult(
  onResult: (params: UpiCallbackParams) => void
) {
  const { pendingCallback, clearCallback } = usePaymentStore();

  useEffect(() => {
    if (pendingCallback) {
      onResult(pendingCallback);
      clearCallback();
    }
  }, [pendingCallback]);
}
