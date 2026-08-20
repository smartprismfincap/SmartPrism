import { useState, useCallback } from 'react';

/** Biometrics are disabled for Expo Go. Re-enable with expo-local-authentication in a dev build. */
export function useBiometricPermission() {
  const [isSupported] = useState(false);

  const check = useCallback(async () => false, []);
  const authenticate = useCallback(async (_promptMessage = 'Verify your identity') => false, []);

  return { isSupported, check, authenticate };
}
