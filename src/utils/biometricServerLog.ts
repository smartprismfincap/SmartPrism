/**
 * Fire-and-forget biometric debug events to the Customer API (writable/logs on server).
 * Never send tokens, MPIN, OTP, or full mobile numbers.
 */
import axios from 'axios';
import { API_BASE_URL } from '../constants/apiConfig';
import { DEVICE_ID_KEY } from '../api/client';
import { storageGet } from './storage';

const MAX_DETAIL = 300;

function trimDetail(detail?: string): string | undefined {
  if (!detail) return undefined;
  const t = detail.trim();
  if (!t) return undefined;
  return t.length > MAX_DETAIL ? t.slice(0, MAX_DETAIL) : t;
}

/** POST /auth/biometric/debug — errors are swallowed so login UX is unaffected. */
export async function logBiometricServer(
  stage: string,
  outcome: string,
  detail?: string,
  deviceId?: string | null,
): Promise<void> {
  try {
    const did = deviceId ?? (await storageGet(DEVICE_ID_KEY));
    await axios.post(
      `${API_BASE_URL}/auth/biometric/debug`,
      {
        stage,
        outcome,
        device_id: did ?? undefined,
        detail: trimDetail(detail),
      },
      { timeout: 8000 },
    );
  } catch {
    // Intentionally silent — debug only
  }
}
