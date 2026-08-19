import { useState, useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';

/**
 * Tracks whether the app is backgrounded or in the inactive/switcher state.
 * Used by App.tsx to render a full-screen shield, preventing the OS
 * app-switcher from revealing financial data in the recent-apps thumbnail.
 */
export function useAppStateGuard() {
  const [isBackground, setIsBackground] = useState(false);

  useEffect(() => {
    const handler = (state: AppStateStatus) => {
      // 'background': app is behind the home screen / another app
      // 'inactive':   iOS app-switcher gesture in progress
      setIsBackground(state === 'background' || state === 'inactive');
    };

    const sub = AppState.addEventListener('change', handler);
    return () => sub.remove();
  }, []);

  return { isBackground };
}
