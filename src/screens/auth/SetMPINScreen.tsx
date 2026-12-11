import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import AuthKeyboardScreen from '../../components/AuthKeyboardScreen';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { register, loginWithMpin } from '../../api/authApi';
import MPINInput from '../../components/MPINInput';
import BrandHeader from '../../components/BrandHeader';
import { COLORS } from '../../constants/colors';
import Toast from 'react-native-toast-message';
import { storageSet } from '../../utils/storage';
import { REGISTERED_MOBILE_KEY, useAuthStore } from '../../stores/authStore';
import { logApiError } from '../../utils/apiError';
import { extractErrorCode, resolveAuthErrorMessage } from '../../utils/errorMessage';
import { unwrapApiData } from '../../utils/authResponse';

type Props = NativeStackScreenProps<AuthStackParamList, 'SetMPIN'>;

// ── MPIN strength ──────────────────────────────────────────────────────────
type Strength = 'empty' | 'weak' | 'ok';

function mpinStrength(mpin: string): Strength {
  if (mpin.length === 0) return 'empty';
  if (mpin.length < 4)   return 'empty';
  // All same digits: 1111, 2222 …
  if (/^(.)\1+$/.test(mpin)) return 'weak';
  // Strictly ascending sequence: 1234, 2345 …
  const d = mpin.split('').map(Number);
  if (d.every((v, i) => i === 0 || v === d[i - 1] + 1)) return 'weak';
  // Strictly descending sequence: 4321, 9876 …
  if (d.every((v, i) => i === 0 || v === d[i - 1] - 1)) return 'weak';
  return 'ok';
}

const STRENGTH_LABEL: Record<Strength, string> = {
  empty: '',
  weak:  'Too simple — avoid repeating or sequential digits',
  ok:    'Good',
};
const STRENGTH_COLOR: Record<Strength, string> = {
  empty: COLORS.border,
  weak:  COLORS.danger,
  ok:    COLORS.success,
};

export default function SetMPINScreen({ route, navigation }: Props) {
  const { mobile, otp_token, customer, loans } = route.params;
  const { login, deviceId } = useAuthStore();
  const [mpin, setMpin]     = useState('');
  const [mpin2, setMpin2]   = useState('');
  const [agreed, setAgreed] = useState(false);
  const [mpinErr, setMpinErr]  = useState('');
  const [mpin2Err, setMpin2Err] = useState('');
  const [agreeErr, setAgreeErr] = useState('');
  const [loading, setLoading]   = useState(false);

  const strength = mpinStrength(mpin);

  const validate = (): boolean => {
    let ok = true;
    if (mpin.length !== 4)      { setMpinErr('MPIN must be 4 digits'); ok = false; }
    else if (strength === 'weak') { setMpinErr(STRENGTH_LABEL.weak);   ok = false; }
    else                          { setMpinErr(''); }

    if (mpin2 !== mpin) { setMpin2Err('MPINs do not match'); ok = false; }
    else                { setMpin2Err(''); }

    if (!agreed) { setAgreeErr('Please accept the Privacy Policy to continue'); ok = false; }
    else         { setAgreeErr(''); }

    return ok;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    const mpinValue = mpin;
    try {
      const registerRes = await register({ otp_token, mpin: mpinValue, mpin_confirm: mpin2 });
      const registerData = unwrapApiData<{ reactivated?: boolean }>(registerRes);
      await storageSet(REGISTERED_MOBILE_KEY, mobile);

      const id = deviceId ?? 'unknown';
      const res = await loginWithMpin(mobile, mpinValue, id);
      const { access_token, refresh_token, customer_name, role_code } = res.data.data;

      await login(
        { access_token, refresh_token },
        customer_name ?? '',
        role_code ?? 'CUSTOMER',
        mobile,
        customer,
        loans,
      );

      Toast.show({
        type: 'success',
        text1: registerData.reactivated ? 'Account restored!' : 'Account created!',
      });
    } catch (e: unknown) {
      logApiError(e, 'auth/register');
      const code = extractErrorCode(e);
      const msg  = resolveAuthErrorMessage(e, 'Registration failed');

      if (code === 'ALREADY_REGISTERED') {
        Alert.alert(
          'Account Already Exists',
          'This mobile number already has an active account. Please log in with your MPIN or use Forgot MPIN to reset it.',
          [{ text: 'Go to Login', onPress: () => navigation.replace('MPINLogin', { mobile }) }],
        );
        return;
      }

      if (code === 'UNAUTHORIZED' || code === 'TOKEN_EXPIRED') {
        Alert.alert(
          'Session Expired',
          'Your OTP session has expired. Please request a new OTP.',
          [{ text: 'OK', onPress: () => navigation.replace('OTPEntry', { mobile }) }],
        );
        return;
      }

      Toast.show({ type: 'error', text1: msg });
    } finally {
      setMpin('');
      setMpin2('');
      setLoading(false);
    }
  };

  return (
    <AuthKeyboardScreen>
        <BrandHeader />
        <Text style={styles.title}>Set Your MPIN</Text>
        <Text style={styles.subtitle}>
          This 4-digit PIN will be used every time you log in.
        </Text>

        {/* ── MPIN entry ── */}
        <Text style={styles.label}>Enter 4-digit MPIN</Text>
        <MPINInput
          value={mpin}
          onChange={(v) => { setMpin(v); setMpinErr(''); }}
          autoFocus
          accessibilityLabel="Enter MPIN"
        />
        {/* Strength bar */}
        {mpin.length === 4 && (
          <View style={styles.strengthRow}>
            <View style={[styles.strengthBar, { backgroundColor: STRENGTH_COLOR[strength] }]} />
            <Text style={[styles.strengthLabel, { color: STRENGTH_COLOR[strength] }]}>
              {STRENGTH_LABEL[strength]}
            </Text>
          </View>
        )}
        {mpinErr ? <Text style={styles.fieldError}>{mpinErr}</Text> : null}

        {/* ── Confirm MPIN ── */}
        <Text style={[styles.label, { marginTop: 24 }]}>Confirm MPIN</Text>
        <MPINInput
          value={mpin2}
          onChange={(v) => { setMpin2(v); setMpin2Err(''); }}
          accessibilityLabel="Confirm MPIN"
        />
        {mpin2Err ? <Text style={styles.fieldError}>{mpin2Err}</Text> : null}

        {/* ── Privacy Policy ── */}
        <TouchableOpacity
          style={styles.checkRow}
          onPress={() => { setAgreed(!agreed); setAgreeErr(''); }}
          accessibilityLabel={agreed ? 'Uncheck privacy policy agreement' : 'Accept privacy policy'}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
        >
          <View style={[styles.checkbox, agreed && styles.checkboxChecked]} />
          <Text style={styles.checkLabel}>
            I have read and accept the{' '}
            <Text
              style={styles.link}
              onPress={() => navigation.navigate('LegalContent', { contentKey: 'privacy' })}
              accessibilityLabel="Privacy Policy link"
              accessibilityRole="link"
            >
              Privacy Policy
            </Text>
          </Text>
        </TouchableOpacity>
        {agreeErr ? <Text style={styles.fieldError}>{agreeErr}</Text> : null}

        {/* ── Submit ── */}
        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleRegister}
          disabled={loading}
          accessibilityLabel="Create account button"
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>Create Account</Text>}
        </TouchableOpacity>
    </AuthKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  title:          { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 4 },
  subtitle:       { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginBottom: 28, lineHeight: 20 },
  label:          { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  fieldError:     { color: COLORS.danger, fontSize: 12, marginTop: 4 },
  strengthRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  strengthBar:    { height: 4, width: 60, borderRadius: 2 },
  strengthLabel:  { fontSize: 12 },
  checkRow:       { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 20 },
  checkbox:       { width: 20, height: 20, borderWidth: 2, borderColor: COLORS.primary, borderRadius: 4, marginTop: 1 },
  checkboxChecked:{ backgroundColor: COLORS.primary },
  checkLabel:     { flex: 1, color: COLORS.text, fontSize: 13, lineHeight: 20 },
  link:           { color: COLORS.primary, textDecorationLine: 'underline' },
  btn:            { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 28 },
  btnDisabled:    { opacity: 0.6 },
  btnText:        { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
