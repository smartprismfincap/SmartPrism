import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import AuthKeyboardScreen from '../../components/AuthKeyboardScreen';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { verifyOtpForSetup, sendOtp } from '../../api/authApi';
import OTPInput from '../../components/OTPInput';
import DevOtpBanner from '../../components/DevOtpBanner';
import BrandHeader from '../../components/BrandHeader';
import { COLORS } from '../../constants/colors';
import { extractDevOtp } from '../../utils/devOtp';
import { extractErrorMessage, extractErrorCode, resolveAuthErrorMessage } from '../../utils/errorMessage';
import { logApiError } from '../../utils/apiError';
import {
  resolvePostOtpRoute,
  unwrapApiData,
  VerifyOtpData,
  SendOtpData,
} from '../../utils/authResponse';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTPVerify'>;

export default function OTPVerifyScreen({ route, navigation }: Props) {
  const {
    mobile,
    nextStep: expectedNextStep = 'set_mpin',
    registrationIntent = true,
  } = route.params;
  const [devOtp, setDevOtp] = useState(route.params.devOtp ?? '');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendSecs, setResendSecs] = useState(30);
  const verifyingRef = useRef(false);

  useEffect(() => {
    if (resendSecs <= 0) return;
    const id = setTimeout(() => setResendSecs((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendSecs]);

  const showVerifyError = (message: string, code?: string | null) => {
    setOtpError(message);
    Toast.show({
      type: 'error',
      text1: 'OTP verification failed',
      text2: code ? `${message} (${code})` : message,
    });
  };

  const navigateAfterVerify = (data: VerifyOtpData) => {
    const routeDecision = resolvePostOtpRoute(data, {
      registrationIntent,
      expectedNextStep,
    });

    if (routeDecision.screen === 'SetMPIN') {
      const firstLoan = routeDecision.data.loans?.[0];
      navigation.replace('SetMPIN', {
        mobile,
        otp_token: routeDecision.data.otp_token!,
        applicationCode: firstLoan?.application_code,
        customer: routeDecision.data.customer as any,
        loans: routeDecision.data.loans as any,
      });
      return;
    }

    if (routeDecision.screen === 'MPINLogin') {
      Alert.alert(
        'Account Already Registered',
        'This mobile number already has an active app account. Please log in with your MPIN.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Enter MPIN', onPress: () => navigation.replace('MPINLogin', { mobile }) },
        ],
      );
      return;
    }

    showVerifyError(routeDecision.message, routeDecision.code);
  };

  const verifyWithCode = async (code: string) => {
    if (verifyingRef.current) return;

    const trimmedOtp = code.replace(/\D/g, '');
    if (trimmedOtp.length !== 6) {
      const msg = 'Enter the 6-digit OTP';
      setOtpError(msg);
      Toast.show({ type: 'error', text1: msg });
      return;
    }

    setOtp(trimmedOtp);
    setOtpError('');
    verifyingRef.current = true;
    setLoading(true);

    try {
      const res = await verifyOtpForSetup(mobile, trimmedOtp);
      const data = unwrapApiData<VerifyOtpData>(res);
      navigateAfterVerify(data);
    } catch (e: any) {
      const code = extractErrorCode(e);

      if (code === 'ALREADY_REGISTERED') {
        Alert.alert(
          'Account Already Registered',
          resolveAuthErrorMessage(e, 'Please log in with your MPIN.'),
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Enter MPIN', onPress: () => navigation.replace('MPINLogin', { mobile }) },
          ],
        );
        return;
      }

      logApiError(e, 'auth/verifyOtpForSetup');
      const msg = extractErrorMessage(e, 'Invalid or expired OTP');

      if (code === 'OTP_NOT_FOUND' || code === 'INVALID_OTP') {
        showVerifyError(
          msg.includes('pending OTP') ? msg : 'OTP expired or already used. Please tap Resend OTP.',
          code,
        );
      } else if (code === 'CUSTOMER_NOT_FOUND') {
        showVerifyError(msg, code);
      } else {
        showVerifyError(msg, code);
      }
    } finally {
      verifyingRef.current = false;
      setLoading(false);
    }
  };

  const handleVerify = () => verifyWithCode(otp);

  const handleResend = async () => {
    if (loading) return;
    setOtpError('');
    setLoading(true);
    try {
      const res = await sendOtp(mobile);
      const payload = unwrapApiData<SendOtpData>(res);
      setDevOtp(extractDevOtp(res) ?? payload.dev_otp ?? '');
      navigation.setParams({
        nextStep: payload.next_step ?? 'set_mpin',
        registrationIntent: true,
      });
      setOtp('');
      setResendSecs(30);
      Toast.show({ type: 'success', text1: 'OTP sent', text2: 'Check SMS for the new code.' });
    } catch (e: any) {
      logApiError(e, 'auth/resendOtp');
      showVerifyError(extractErrorMessage(e, 'Failed to resend OTP'), extractErrorCode(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthKeyboardScreen>
        <BrandHeader />
        <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.subtitle}>
          OTP for <Text style={styles.mobile}>XXXXXX{mobile.slice(-4)}</Text>
        </Text>

        <DevOtpBanner otp={devOtp} onUse={() => setOtp(devOtp)} />

        <Text style={styles.label}>Enter 6-digit OTP</Text>
        <Text style={styles.autofillHint}>OTP will be read automatically from your SMS when available.</Text>
        <OTPInput
          value={otp}
          onChange={(v) => { setOtp(v); setOtpError(''); }}
          onComplete={verifyWithCode}
          allowAutofill
          autoFocus
          style={styles.otpRow}
        />
        {otpError ? <Text style={styles.fieldError}>{otpError}</Text> : null}

        <View style={styles.resendRow}>
          {resendSecs > 0 ? (
            <Text style={styles.resendTimer}>Resend OTP in {resendSecs}s</Text>
          ) : (
            <TouchableOpacity onPress={handleResend} disabled={loading} accessibilityLabel="Resend OTP" accessibilityRole="button">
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
    </AuthKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  title:        { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 4, marginTop: 8 },
  subtitle:     { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginBottom: 28 },
  mobile:       { fontWeight: '700', color: COLORS.text },
  label:        { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  autofillHint: { fontSize: 11, color: COLORS.textMuted, marginBottom: 10, lineHeight: 16 },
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
