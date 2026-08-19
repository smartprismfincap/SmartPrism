import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as LocalAuthentication from 'expo-local-authentication';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { loginWithMpin, refreshAccessToken } from '../../api/authApi';
import { useAuthStore } from '../../stores/authStore';
import MPINInput from '../../components/MPINInput';
import { COLORS } from '../../constants/colors';
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<AuthStackParamList, 'MPINLogin'>;

const MAX_BIO_FAILURES = 3;

export default function MPINLoginScreen({ route, navigation }: Props) {
  const { mobile } = route.params;
  const [mpin, setMpin]               = useState('');
  const [mpinErr, setMpinErr]         = useState('');
  const [loading, setLoading]         = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioHidden, setBioHidden]     = useState(false);
  const bioFailCount                  = useRef(0);
  const { login, refreshToken, deviceId } = useAuthStore();

  useEffect(() => {
    checkBiometric();
  }, []);

  const checkBiometric = async () => {
    const hardware  = await LocalAuthentication.hasHardwareAsync();
    const enrolled  = await LocalAuthentication.isEnrolledAsync();
    setBioAvailable(hardware && enrolled);
    // Auto-prompt biometrics on first load if available
    if (hardware && enrolled) tryBiometric();
  };

  const tryBiometric = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Log in to SPF Finance',
      cancelLabel:   'Use MPIN instead',
      fallbackLabel: 'Use MPIN',
      disableDeviceFallback: false,
    });

    if (result.success) {
      // Use stored refresh token to obtain a new access token silently
      await handleBiometricLogin();
    } else {
      bioFailCount.current += 1;
      if (bioFailCount.current >= MAX_BIO_FAILURES) {
        setBioHidden(true);
        Toast.show({ type: 'info', text1: 'Biometric disabled for this session after too many failures.' });
      }
    }
  };

  const handleBiometricLogin = async () => {
    if (!refreshToken || !deviceId) {
      Toast.show({ type: 'error', text1: 'Session expired. Please log in with MPIN.' });
      return;
    }
    setLoading(true);
    try {
      const res = await refreshAccessToken(refreshToken, deviceId);
      const { access_token, refresh_token: newRefresh, customer_name, role_code } = res.data.data;
      await login(
        { access_token, refresh_token: newRefresh },
        customer_name ?? '',
        role_code ?? 'CUSTOMER'
      );
    } catch {
      Toast.show({ type: 'error', text1: 'Biometric login failed. Use your MPIN.' });
    } finally {
      setLoading(false);
    }
  };

  const handleMpinLogin = async () => {
    if (mpin.length !== 4) {
      setMpinErr('Enter your 4-digit MPIN');
      return;
    }
    setMpinErr('');
    setLoading(true);
    try {
      const id = deviceId ?? 'unknown';
      const res = await loginWithMpin(mobile, mpin, id);
      const { access_token, refresh_token, customer_name, role_code } = res.data.data;
      await login({ access_token, refresh_token }, customer_name ?? '', role_code ?? 'CUSTOMER');
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message ?? 'Login failed' });
    } finally {
      setMpin(''); // Clear MPIN from memory immediately after API call
      setLoading(false);
    }
  };

  const showBioBtn = bioAvailable && !bioHidden;

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <Text style={styles.brand} accessibilityRole="header">SPF Finance</Text>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.maskedMobile}>XXXXXX{mobile.slice(-4)}</Text>

        <Text style={styles.label}>Enter your MPIN</Text>
        <MPINInput
          value={mpin}
          onChange={(v) => { setMpin(v); setMpinErr(''); }}
          autoFocus={!bioAvailable}
          accessibilityLabel="Enter your 4-digit MPIN"
        />
        {mpinErr ? <Text style={styles.fieldError}>{mpinErr}</Text> : null}

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleMpinLogin}
          disabled={loading}
          accessibilityLabel="Login button"
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>Login</Text>}
        </TouchableOpacity>

        <View style={styles.links}>
          {showBioBtn && (
            <TouchableOpacity
              onPress={tryBiometric}
              accessibilityLabel="Use biometric login"
              accessibilityRole="button"
            >
              <Text style={styles.link}>🔬 Use Biometrics</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotMPIN', { mobile })}
            accessibilityLabel="Forgot MPIN, navigate to reset"
            accessibilityRole="button"
          >
            <Text style={styles.link}>Forgot MPIN?</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper:       { flex: 1, backgroundColor: COLORS.background },
  container:     { flex: 1, justifyContent: 'center', padding: 28 },
  brand:         { fontSize: 26, fontWeight: '800', color: COLORS.primary, textAlign: 'center', marginBottom: 4 },
  title:         { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 4 },
  maskedMobile:  { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 36, letterSpacing: 2 },
  label:         { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  fieldError:    { color: COLORS.danger, fontSize: 12, marginTop: 4, textAlign: 'center' },
  btn:           { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 28 },
  btnDisabled:   { opacity: 0.6 },
  btnText:       { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  links:         { marginTop: 20, gap: 12, alignItems: 'center' },
  link:          { color: COLORS.primary, fontSize: 14 },
});
