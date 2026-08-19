import { useState, useCallback } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';

export function useBiometricPermission() {
  const [isSupported, setIsSupported] = useState<boolean | null>(null);

  const check = useCallback(async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled   = await LocalAuthentication.isEnrolledAsync();
    setIsSupported(compatible && enrolled);
    return compatible && enrolled;
  }, []);

  const authenticate = useCallback(async (promptMessage = 'Verify your identity') => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use MPIN instead',
      fallbackLabel: 'Use MPIN',
      disableDeviceFallback: false,
    });
    return result.success;
  }, []);

  return { isSupported, check, authenticate };
}
