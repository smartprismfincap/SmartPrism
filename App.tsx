import React, { useEffect } from 'react';
import {
  View, StyleSheet, TouchableWithoutFeedback,
} from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { preventScreenCaptureAsync } from 'expo-screen-capture';
import RootNavigator from './src/navigation/RootNavigator';
import { useAppStateGuard } from './src/hooks/useAppStateGuard';
import { useDeepLink } from './src/hooks/useDeepLink';
import { useIdleTimer } from './src/hooks/useIdleTimer';
import { useAuthStore } from './src/stores/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

// ─── Inner component so hooks can access QueryClient and auth context ────────
function AppInner() {
  const { isAuthenticated } = useAuthStore();
  const { isBackground }    = useAppStateGuard();
  const { resetTimer }      = useIdleTimer();

  // ① Global deep-link handler (UPI callbacks, cold-start and warm)
  useDeepLink();

  // ② Screenshot / screen-recording prevention — applied once, never lifted.
  //    FLAG_SECURE on Android; UIScreen.isCaptured prevention on iOS.
  //    Never call allowScreenCaptureAsync() anywhere in the app.
  useEffect(() => {
    preventScreenCaptureAsync();
  }, []);

  return (
    // ③ Idle timer: any touch anywhere in the authenticated app resets the countdown.
    //    TouchableWithoutFeedback intercepts touches without consuming them.
    <TouchableWithoutFeedback
      onPress={isAuthenticated ? resetTimer : undefined}
      accessible={false}
    >
      <View style={styles.root}>
        <RootNavigator />
        <Toast />

        {/* ④ Background shield — full-screen opaque overlay that hides financial
             data from the OS recent-apps switcher thumbnail.
             Rendered on top of everything; pointerEvents="none" so it cannot
             intercept touches when the app is in the foreground.              */}
        {isBackground && (
          <View
            style={styles.backgroundShield}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        )}
      </View>
    </TouchableWithoutFeedback>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backgroundShield: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
    opacity: 1,
    zIndex: 9999,
  },
});
