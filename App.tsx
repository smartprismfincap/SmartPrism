import React from 'react';
import {
  View, StyleSheet, TouchableWithoutFeedback,
} from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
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

function AppInner() {
  const { isAuthenticated } = useAuthStore();
  const { isBackground }    = useAppStateGuard();
  const { resetTimer }      = useIdleTimer();

  useDeepLink();

  return (
    <TouchableWithoutFeedback
      onPress={isAuthenticated ? resetTimer : undefined}
      accessible={false}
    >
      <View style={styles.root}>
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
