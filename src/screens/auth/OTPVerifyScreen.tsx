import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { verifyOtp, sendOtp } from '../../api/authApi';
import OTPInput from '../../components/OTPInput';
import DevOtpBanner from '../../components/DevOtpBanner';
import { COLORS } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { extractDevOtp } from '../../utils/devOtp';
import { logApiError } from '../../utils/apiError';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTPVerify'>;

export default function OTPVerifyScreen({ route, navigation }: Props) {
  const { mobile } = route.params;
  const login = useAuthStore((s) => s.login);
  const [devOtp, setDevOtp] = useState(route.params.devOtp ?? '');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendSecs, setResendSecs] = useState(30);

  useEffect(() => {
    if (resendSecs <= 0) return;
    const id = setTimeout(() => setResendSecs((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendSecs]);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      setOtpError('Enter the 6-digit OTP');
      return;
    }
    setOtpError('');
    setLoading(true);
    try {
      const res = await verifyOtp(mobile, otp);
      const data = res.data.data;

      if (data?.access_token && data?.refresh_token) {
        await login(
          { access_token: data.access_token, refresh_token: data.refresh_token },
          data.customer_name ?? '',
          data.role_code ?? 'CUSTOMER',
          mobile,
          data.customer ?? undefined,
          data.loans ?? undefined
        );
        return;
      }

      // Legacy register flow (when full API is restored)
      if (data?.is_registered) {
        navigation.replace('MPINLogin', { mobile });
      } else if (data?.otp_token) {
        navigation.replace('SetMPIN', { mobile, otp_token: data.otp_token });
      }
    } catch (e: any) {
      logApiError(e, 'auth/verifyOtp');
      setOtpError(e?.response?.data?.message ?? e?.message ?? 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await sendOtp(mobile);
      setDevOtp(extractDevOtp(res) ?? '');
      setOtp('');
      setResendSecs(30);
      console.log('[auth/resendOtp] OTP regenerated');
    } catch (e: any) {
      logApiError(e, 'auth/resendOtp');
      setOtpError(e?.response?.data?.message ?? e?.message ?? 'Failed to resend OTP');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.wrapper} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand} accessibilityRole="header">SPF Finance</Text>
        <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.subtitle}>
          OTP for <Text style={styles.mobile}>XXXXXX{mobile.slice(-4)}</Text>
        </Text>

        <DevOtpBanner otp={devOtp} onUse={() => setOtp(devOtp)} />

        <Text style={styles.label}>Enter 6-digit OTP</Text>
        <OTPInput value={otp} onChange={setOtp} allowAutofill autoFocus style={styles.otpRow} />
        {otpError ? <Text style={styles.fieldError}>{otpError}</Text> : null}

        <View style={styles.resendRow}>
          {resendSecs > 0 ? (
            <Text style={styles.resendTimer}>Resend OTP in {resendSecs}s</Text>
          ) : (
            <TouchableOpacity onPress={handleResend} accessibilityLabel="Resend OTP" accessibilityRole="button">
              <Text style={styles.resendLink}>Resend OTP</Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleVerify}
          disabled={loading}
          accessibilityLabel="Verify button"
          accessibilityRole="button"
        >
          {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Verify</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button">
          <Text style={styles.backText}>← Change mobile number</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper:      { flex: 1, backgroundColor: COLORS.background },
  container:    { flexGrow: 1, justifyContent: 'center', padding: 28 },
  brand:        { fontSize: 26, fontWeight: '800', color: COLORS.primary, textAlign: 'center', marginBottom: 2 },
  title:        { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 4 },
  subtitle:     { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginBottom: 28 },
  mobile:       { fontWeight: '700', color: COLORS.text },
  label:        { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 10 },
  otpRow:       { marginBottom: 4 },
  fieldError:   { color: COLORS.danger, fontSize: 12, marginTop: 4 },
  resendRow:    { alignItems: 'flex-end', marginTop: 8 },
  resendTimer:  { fontSize: 12, color: COLORS.textMuted },
  resendLink:   { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  btn:          { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 28 },
  btnDisabled:  { opacity: 0.6 },
  btnText:      { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  backBtn:      { marginTop: 16, alignItems: 'center' },
  backText:     { color: COLORS.primary, fontSize: 13 },
});
