import React from 'react';
import { View, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import RootNavigator from './src/navigation/RootNavigator';
import { useAppStateGuard } from './src/hooks/useAppStateGuard';
import { useDeepLink } from './src/hooks/useDeepLink';
import { useIdleTimer } from './src/hooks/useIdleTimer';
import { useVersionCheck } from './src/hooks/useVersionCheck';
import { useAuthStore } from './src/stores/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function AppInner() {
  const { isAuthenticated } = useAuthStore();
  const { isBackground }    = useAppStateGuard();
  const { touchProps }      = useIdleTimer();

  useVersionCheck();
  useDeepLink();

  return (
    <View style={styles.root} {...(isAuthenticated ? touchProps : undefined)}>
      <RootNavigator />
      <Toast />

      {isBackground && (
        <View
          style={styles.backgroundShield}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppInner />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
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
