import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import AuthKeyboardScreen from '../../components/AuthKeyboardScreen';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { sendMpinResetOtp, resetMpin } from '../../api/authApi';
import OTPInput from '../../components/OTPInput';
import MPINInput from '../../components/MPINInput';
import BrandHeader from '../../components/BrandHeader';
import { COLORS } from '../../constants/colors';
import Toast from 'react-native-toast-message';
import { extractErrorCode, resolveAuthErrorMessage, shouldOfferOtpRecovery } from '../../utils/errorMessage';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotMPIN'>;

type Step = 'mobile' | 'verify' | 'newmpin';

export default function ForgotMPINScreen({ route, navigation }: Props) {
  const [mobile, setMobile]       = useState(route.params?.mobile ?? '');
  const [mobileErr, setMobileErr] = useState('');
  const [otp, setOtp]             = useState('');
  const [otpToken, setOtpToken]   = useState('');
  const [otpErr, setOtpErr]       = useState('');
  const [newMpin, setNewMpin]     = useState('');
  const [confirmMpin, setConfirmMpin] = useState('');
  const [mpinErr, setMpinErr]     = useState('');
  const [confirmErr, setConfirmErr] = useState('');
  const [step, setStep]           = useState<Step>('mobile');
  const [loading, setLoading]     = useState(false);
  const [resendSecs, setResendSecs] = useState(0);

  // Countdown for resend button
  useEffect(() => {
    if (resendSecs <= 0) return;
    const id = setTimeout(() => setResendSecs((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendSecs]);

  // ── Step 1: send OTP ───────────────────────────────────────────────────────
  const handleSendOtp = async () => {
    if (!/^\d{10}$/.test(mobile)) {
      setMobileErr('Enter a valid 10-digit mobile number');
      return;
    }
    setMobileErr('');
    setLoading(true);
    try {
      await sendMpinResetOtp(mobile);
      setResendSecs(30);
      setStep('verify');
      Toast.show({ type: 'success', text1: 'OTP sent' });
    } catch (e: any) {
      const msg = resolveAuthErrorMessage(e, 'Failed to send OTP');
      Toast.show({ type: 'error', text1: msg });
      if (shouldOfferOtpRecovery(e)) {
        Alert.alert(
          'Account Not Available',
          msg,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Login with OTP', onPress: () => navigation.navigate('OTPEntry', { mobile }) },
          ],
        );
      }
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    try {
      await sendMpinResetOtp(mobile);
      setOtp('');
      setResendSecs(30);
      Toast.show({ type: 'success', text1: 'OTP resent' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: resolveAuthErrorMessage(e, 'Failed to resend OTP') });
    }
  };

  // ── Step 2: verify OTP → store token, advance ────────────────────────────
  const handleVerifyOtp = (code?: string) => {
    const digits = (code ?? otp).replace(/\D/g, '');
    if (digits.length !== 6) { setOtpErr('Enter the 6-digit OTP'); return; }
    setOtp(digits);
    setOtpErr('');
    setOtpToken(digits);
    setStep('newmpin');
  };

  // ── Step 3: set new MPIN ──────────────────────────────────────────────────
  const handleReset = async () => {
    if (newMpin.length !== 4) {
      setMpinErr('MPIN must be exactly 4 digits');
      return;
    }
    if (confirmMpin !== newMpin) {
      setConfirmErr('MPINs do not match');
      return;
    }
    if (!otpToken) {
      Toast.show({ type: 'error', text1: 'OTP session expired. Please verify OTP again.' });
      setStep('verify');
      return;
    }

    setMpinErr('');
    setConfirmErr('');
    setLoading(true);
    try {
      await resetMpin({
        mobile,
        otp: otpToken,
        new_mpin: newMpin,
        new_mpin_confirm: confirmMpin,
      });
      Toast.show({ type: 'success', text1: 'MPIN reset successfully' });
      navigation.replace('MPINLogin', { mobile });
    } catch (e: unknown) {
      const code = extractErrorCode(e);
      const msg  = resolveAuthErrorMessage(e, 'Reset failed');
      Toast.show({ type: 'error', text1: msg });

      // Only send user back to OTP when the OTP itself is invalid or expired
      if (code === 'OTP_NOT_FOUND' || code === 'INVALID_OTP' || code === 'OTP_MAX_ATTEMPTS') {
        setStep('verify');
        setOtp('');
        setOtpToken('');
      }
      setNewMpin('');
      setConfirmMpin('');
    } finally { setLoading(false); }
  };

  return (
    <AuthKeyboardScreen>
        <BrandHeader />
        <Text style={styles.title}>Reset MPIN</Text>

        {/* ── Step 1: Mobile ── */}
        {step === 'mobile' && (
          <>
            <Text style={styles.subtitle}>Enter your registered mobile number.</Text>
            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={[styles.input, mobileErr ? styles.inputError : null]}
              value={mobile}
              onChangeText={(t) => { setMobile(t.replace(/\D/g, '')); setMobileErr(''); }}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="10-digit mobile"
              placeholderTextColor={COLORS.textMuted}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSendOtp}
              accessibilityLabel="Mobile number input"
              importantForAutofill="yes"
              textContentType="telephoneNumber"
            />
            {mobileErr ? <Text style={styles.fieldError}>{mobileErr}</Text> : null}
            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleSendOtp}
              disabled={loading}
              accessibilityLabel="Send OTP for MPIN reset"
              accessibilityRole="button"
              accessibilityState={{ disabled: loading }}
            >
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Send OTP</Text>}
            </TouchableOpacity>
          </>
        )}

        {/* ── Step 2: OTP ── */}
        {step === 'verify' && (
          <>
            <Text style={styles.subtitle}>
              OTP sent to <Text style={{ fontWeight: '700' }}>XXXXXX{mobile.slice(-4)}</Text>
            </Text>
            <Text style={styles.label}>Enter 6-digit OTP</Text>
            <Text style={styles.autofillHint}>OTP will be read automatically from your SMS when available.</Text>
            <OTPInput
              value={otp}
              onChange={(v) => { setOtp(v); setOtpErr(''); }}
              onComplete={handleVerifyOtp}
              allowAutofill
              autoFocus
            />
            {otpErr ? <Text style={styles.fieldError}>{otpErr}</Text> : null}
            <View style={styles.resendRow}>
              {resendSecs > 0
                ? <Text style={styles.resendTimer}>Resend in {resendSecs}s</Text>
                : (
                  <TouchableOpacity onPress={handleResend} accessibilityLabel="Resend OTP" accessibilityRole="button">
                    <Text style={styles.resendLink}>Resend OTP</Text>
                  </TouchableOpacity>
                )}
            </View>
            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={() => handleVerifyOtp()}
              disabled={loading}
              accessibilityLabel="Continue to set new MPIN"
              accessibilityRole="button"
            >
              <Text style={styles.btnText}>Continue</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Step 3: New MPIN ── */}
        {step === 'newmpin' && (
          <>
            <Text style={styles.subtitle}>Choose a new 4-digit MPIN.</Text>
            <Text style={styles.label}>New MPIN</Text>
            <MPINInput
              value={newMpin}
              onChange={(v) => { setNewMpin(v); setMpinErr(''); }}
              autoFocus
              accessibilityLabel="Enter new MPIN"
            />
            {mpinErr ? <Text style={styles.fieldError}>{mpinErr}</Text> : null}

            <Text style={[styles.label, { marginTop: 20 }]}>Confirm MPIN</Text>
            <MPINInput
              value={confirmMpin}
              onChange={(v) => { setConfirmMpin(v); setConfirmErr(''); }}
              accessibilityLabel="Confirm new MPIN"
            />
            {confirmErr ? <Text style={styles.fieldError}>{confirmErr}</Text> : null}

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleReset}
              disabled={loading}
              accessibilityLabel="Confirm MPIN reset"
              accessibilityRole="button"
              accessibilityState={{ disabled: loading }}
            >
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Set New MPIN</Text>}
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text style={styles.backText}>← Back to Login</Text>
        </TouchableOpacity>
    </AuthKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  title:       { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 4 },
  subtitle:    { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  label:       { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  autofillHint:{ fontSize: 11, color: COLORS.textMuted, marginBottom: 10, lineHeight: 16 },
  input:       { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 18, color: COLORS.text, backgroundColor: COLORS.white, letterSpacing: 3 },
  inputError:  { borderColor: COLORS.danger },
  fieldError:  { color: COLORS.danger, fontSize: 12, marginTop: 4 },
  resendRow:   { alignItems: 'flex-end', marginTop: 8, marginBottom: 4 },
  resendTimer: { fontSize: 12, color: COLORS.textMuted },
  resendLink:  { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  btn:         { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 28 },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  backBtn:     { marginTop: 20, alignItems: 'center' },
  backText:    { color: COLORS.primary, fontSize: 13 },
});
