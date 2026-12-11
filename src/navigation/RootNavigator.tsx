import React, { useEffect, useState } from 'react';
import { View, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../stores/authStore';
import { useConfigStore } from '../stores/configStore';
import { getAppConfig } from '../api/paymentApi';
import { parseYesNoConfig } from '../utils/appConfig';
import { navigationRef } from './navigationRef';
import { COLORS } from '../constants/colors';
import { LOGO } from '../constants/branding';
import AuthStack from './AuthStack';
import AppStack from './AppStack';

// ── Splash / loading gate ────────────────────────────────────────────────────
function SplashScreen() {
  return (
    <View style={styles.splash}>
      <Image source={LOGO} style={styles.splashLogo} resizeMode="contain" accessibilityLabel="Smart Prism logo" />
      <ActivityIndicator size="large" color={COLORS.primary} style={styles.splashSpinner} />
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
          allowPartialPayment:  parseYesNoConfig(cfg.allow_partial_payment, true),
          sessionIdleMinutes:   minutes,
          upiMerchantName:      cfg.upi_merchant_name ?? '',
          appBrandName:         cfg.app_brand_name ?? '',
          companyContactName:   cfg.company_contact_name ?? '',
          companyEmail:         cfg.company_email ?? '',
          companyPhone:         cfg.company_phone ?? '',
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
  splashLogo:    { width: 72, height: 72, marginBottom: 24 },
  splashSpinner: { marginTop: 8 },
});
