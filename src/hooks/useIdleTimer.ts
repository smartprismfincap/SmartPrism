import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus, GestureResponderEvent } from 'react-native';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../stores/authStore';

/**
 * Auto-logout after `session_idle_minutes` of inactivity.
 *
 * Usage — wrap your root authenticated view:
 *   const { touchProps } = useIdleTimer();
 *   return <View {...touchProps}> ... </View>
 *
 * The hook reads `sessionIdleMinutes` from authStore (set after fetching /config/app).
 * Any touch resets the countdown. AppState background also pauses the timer.
 */
export function useIdleTimer() {
  const { softLogout, sessionIdleMinutes } = useAuthStore();
  const timeoutMs = sessionIdleMinutes * 60 * 1000;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const resetTimer = useCallback(() => {
    clearTimer();
    timer.current = setTimeout(async () => {
      // Use softLogout when biometric is opted-in so the stored refresh token
      // is preserved and the user can re-auth with fingerprint instead of MPIN.
      await softLogout();
      Toast.show({
        type: 'info',
        text1: 'Session timed out for security.',
        visibilityTime: 4000,
      });
    }, timeoutMs);
  }, [softLogout, timeoutMs, clearTimer]);

  // Start / restart on mount and whenever timeoutMs changes
  useEffect(() => {
    resetTimer();
    return clearTimer;
  }, [resetTimer, clearTimer]);

  // Pause timer when app goes to background; restart when it comes back
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        resetTimer();
      } else {
        clearTimer();
      }
    });
    return () => sub.remove();
  }, [resetTimer, clearTimer]);

  // Return a prop object to spread onto the root View (onTouchStart resets timer)
  const touchProps = {
    onTouchStart: (_e: GestureResponderEvent) => resetTimer(),
  };

  return { touchProps, resetTimer };
}
