import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { loginWithMpin } from '../../api/authApi';
import { useAuthStore } from '../../stores/authStore';
import MPINInput from '../../components/MPINInput';
import { COLORS } from '../../constants/colors';
import { logApiError } from '../../utils/apiError';

type Props = NativeStackScreenProps<AuthStackParamList, 'MPINLogin'>;

export default function MPINLoginScreen({ route, navigation }: Props) {
  const storedMobile = route.params?.mobile ?? '';
  const [mobile, setMobile] = useState(storedMobile);
  const [mpin, setMpin]     = useState('');
  const [mpinErr, setMpinErr] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, deviceId } = useAuthStore();

  const handleMpinLogin = async () => {
    if (!/^\d{10}$/.test(mobile)) {
      setMpinErr('Enter your 10-digit mobile number');
      return;
    }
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
      await login(
        { access_token, refresh_token },
        customer_name ?? '',
        role_code ?? 'CUSTOMER',
        mobile
      );
    } catch (e: any) {
      logApiError(e, 'auth/loginWithMpin');
      setMpinErr(e?.response?.data?.message ?? 'Login failed');
    } finally {
      setMpin('');
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <Text style={styles.brand} accessibilityRole="header">SPF Finance</Text>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Enter your MPIN to log in</Text>

        {!storedMobile ? (
          <>
            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={styles.input}
              value={mobile}
              onChangeText={(t) => { setMobile(t.replace(/\D/g, '')); setMpinErr(''); }}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="10-digit mobile"
              placeholderTextColor={COLORS.textMuted}
              accessibilityLabel="Mobile number input"
            />
          </>
        ) : (
          <Text style={styles.maskedMobile}>XXXXXX{storedMobile.slice(-4)}</Text>
        )}

        <Text style={styles.label}>Enter your MPIN</Text>
        <MPINInput
          value={mpin}
          onChange={(v) => { setMpin(v); setMpinErr(''); }}
          autoFocus={!!storedMobile}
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
          <TouchableOpacity
            onPress={() => navigation.navigate('OTPEntry')}
            accessibilityLabel="Not registered, login with OTP"
            accessibilityRole="button"
          >
            <Text style={styles.link}>Not registered? Login with OTP</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotMPIN', { mobile: mobile || undefined })}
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
  subtitle:      { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 28 },
  maskedMobile:  { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 36, letterSpacing: 2 },
  label:         { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  input:         { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 16, color: COLORS.text, backgroundColor: COLORS.white, marginBottom: 20, letterSpacing: 2 },
  fieldError:    { color: COLORS.danger, fontSize: 12, marginTop: 4, textAlign: 'center' },
  btn:           { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 28 },
  btnDisabled:   { opacity: 0.6 },
  btnText:       { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  links:         { marginTop: 20, gap: 12, alignItems: 'center' },
  link:          { color: COLORS.primary, fontSize: 14 },
});
