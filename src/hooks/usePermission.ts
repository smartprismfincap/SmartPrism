import { useState, useCallback } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { logBiometricServer } from '../utils/biometricServerLog';

/**
 * Biometric permission hook using expo-local-authentication.
 * Works in Expo Go on a real physical device that has fingerprint/face enrolled.
 * Returns false on simulators or devices with no biometrics enrolled.
 */
export function useBiometricPermission() {
  const [isSupported, setIsSupported] = useState<boolean | null>(null);

  /** Check whether the device has biometric hardware AND enrolled credentials. */
  const check = useCallback(async (): Promise<boolean> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        setIsSupported(false);
        void logBiometricServer('device_check', 'FAIL', 'no_hardware');
        return false;
      }
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setIsSupported(enrolled);
      void logBiometricServer('device_check', enrolled ? 'OK' : 'FAIL', enrolled ? 'enrolled' : 'not_enrolled');
      return enrolled;
    } catch (e) {
      setIsSupported(false);
      void logBiometricServer('device_check', 'FAIL', String((e as Error)?.message ?? e));
      return false;
    }
  }, []);

  /** Trigger the OS biometric prompt. Returns true only on successful authentication. */
  const authenticate = useCallback(async (promptMessage = 'Verify your identity'): Promise<boolean> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        void logBiometricServer('local_auth', 'FAIL', 'no_hardware');
        return false;
      }

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        void logBiometricServer('local_auth', 'FAIL', 'not_enrolled');
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Use MPIN',
        disableDeviceFallback: false,
      });
      const detail = result.success
        ? 'success'
        : [result.error, result.warning].filter(Boolean).join('|') || 'unknown';
      void logBiometricServer('local_auth', result.success ? 'OK' : 'FAIL', detail);
      return result.success;
    } catch (e) {
      void logBiometricServer('local_auth', 'FAIL', String((e as Error)?.message ?? e));
      return false;
    }
  }, []);

  return { isSupported, check, authenticate };
}
