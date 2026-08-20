import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../stores/authStore';
import { useConfigStore } from '../stores/configStore';
import { getAppConfig } from '../api/paymentApi';
import { navigationRef } from './navigationRef';
import { COLORS } from '../constants/colors';
import AuthStack from './AuthStack';
import AppStack from './AppStack';

// ── Splash / loading gate ────────────────────────────────────────────────────
function SplashScreen() {
  return (
    <View style={styles.splash}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}

// ── Authenticated wrapper — loads /config/app once on login ──────────────────
function AuthenticatedRoot() {
  const { setSessionIdleMinutes } = useAuthStore();
  const { setConfig }             = useConfigStore();

  useEffect(() => {
    getAppConfig()
      .then((res) => {
        const cfg     = res.data.data;
        const minutes = Number(cfg.session_idle_minutes ?? 10);
        setConfig({
          allowPartialPayment: cfg.allow_partial_payment === true || cfg.allow_partial_payment === 1,
          sessionIdleMinutes:  minutes,
          upiMerchantName:     cfg.upi_merchant_name ?? '',
        });
        setSessionIdleMinutes(minutes);
      })
      .catch(() => {});
  }, []);

  return <AppStack />;
}

// ── Root ─────────────────────────────────────────────────────────────────────
export default function RootNavigator() {
  const { isAuthenticated, loadStoredSession, registeredMobile } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredSession().finally(() => setLoading(false));
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      {loading
        ? <SplashScreen />
        : isAuthenticated
          ? <AuthenticatedRoot />
          : <AuthStack registeredMobile={registeredMobile} />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
