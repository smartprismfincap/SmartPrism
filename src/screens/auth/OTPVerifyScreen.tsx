import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { verifyOtp, sendOtp } from '../../api/authApi';
import OTPInput from '../../components/OTPInput';
import { COLORS } from '../../constants/colors';
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTPVerify'>;

const DOB_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export default function OTPVerifyScreen({ route, navigation }: Props) {
  const { mobile } = route.params;
  const [otp, setOtp]         = useState('');
  const [dob, setDob]         = useState('');
  const [otpError, setOtpError] = useState('');
  const [dobError, setDobError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendSecs, setResendSecs] = useState(30);
  const dobRef = useRef<TextInput>(null);

  // Countdown timer for resend
  useEffect(() => {
    if (resendSecs <= 0) return;
    const id = setTimeout(() => setResendSecs((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendSecs]);

  // Move focus to DOB when OTP is complete
  useEffect(() => {
    if (otp.length === 6) dobRef.current?.focus();
  }, [otp]);

  const validate = (): boolean => {
    let ok = true;
    if (otp.length !== 6) {
      setOtpError('Enter the 6-digit OTP'); ok = false;
    } else { setOtpError(''); }

    if (!DOB_RE.test(dob)) {
      setDobError('Enter date of birth in YYYY-MM-DD format'); ok = false;
    } else { setDobError(''); }

    return ok;
  };

  const handleVerify = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await verifyOtp(mobile, otp);
      const { otp_token, is_registered } = res.data.data;
      if (is_registered) {
        navigation.replace('MPINLogin', { mobile });
      } else {
        navigation.replace('SetMPIN', { mobile, otp_token, dob });
      }
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message ?? 'Invalid or expired OTP' });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await sendOtp(mobile);
      setOtp('');
      setResendSecs(30);
      Toast.show({ type: 'success', text1: 'OTP resent successfully' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message ?? 'Failed to resend OTP' });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand} accessibilityRole="header">SPF Finance</Text>
        <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.subtitle}>
          OTP sent to <Text style={styles.mobile}>XXXXXX{mobile.slice(-4)}</Text>
        </Text>

        {/* ── OTP boxes ── */}
        <Text style={styles.label}>Enter 6-digit OTP</Text>
        <OTPInput
          value={otp}
          onChange={setOtp}
          allowAutofill
          autoFocus
          style={styles.otpRow}
        />
        {otpError ? <Text style={styles.fieldError}>{otpError}</Text> : null}

        {/* ── Resend ── */}
        <View style={styles.resendRow}>
          {resendSecs > 0
            ? <Text style={styles.resendTimer}>Resend OTP in {resendSecs}s</Text>
            : (
              <TouchableOpacity
                onPress={handleResend}
                accessibilityLabel="Resend OTP"
                accessibilityRole="button"
              >
                <Text style={styles.resendLink}>Resend OTP</Text>
              </TouchableOpacity>
            )}
        </View>

        {/* ── DOB ── */}
        <Text style={[styles.label, { marginTop: 20 }]}>Date of Birth</Text>
        <TextInput
          ref={dobRef}
          style={[styles.input, dobError ? styles.inputError : null]}
          value={dob}
          onChangeText={(t) => { setDob(t); setDobError(''); }}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={COLORS.textMuted}
          maxLength={10}
          returnKeyType="done"
          onSubmitEditing={handleVerify}
          accessibilityLabel="Date of birth input"
          accessibilityHint="Enter your date of birth in year-month-day format"
        />
        {dobError ? <Text style={styles.fieldError}>{dobError}</Text> : null}

        {/* ── Submit ── */}
        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleVerify}
          disabled={loading}
          accessibilityLabel="Verify button"
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>Verify</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          accessibilityLabel="Change mobile number"
          accessibilityRole="button"
          style={styles.backBtn}
        >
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
  input:        { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 16, color: COLORS.text, backgroundColor: COLORS.white },
  inputError:   { borderColor: COLORS.danger },
  btn:          { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 28 },
  btnDisabled:  { opacity: 0.6 },
  btnText:      { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  backBtn:      { marginTop: 16, alignItems: 'center' },
  backText:     { color: COLORS.primary, fontSize: 13 },
});
