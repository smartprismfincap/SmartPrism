import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { loginWithMpin, updateBiometricEnabled } from '../../api/authApi';
import { useAuthStore } from '../../stores/authStore';
import MPINInput from '../../components/MPINInput';
import AuthKeyboardScreen from '../../components/AuthKeyboardScreen';
import BrandHeader from '../../components/BrandHeader';
import LegalFooter from '../../components/LegalFooter';
import { COLORS } from '../../constants/colors';
import { resolveAuthErrorMessage, shouldOfferOtpRecovery } from '../../utils/errorMessage';
import { useBiometricPermission } from '../../hooks/usePermission';
import { logBiometricServer } from '../../utils/biometricServerLog';

type Props = NativeStackScreenProps<AuthStackParamList, 'MPINLogin'>;

export default function MPINLoginScreen({ route, navigation }: Props) {
  const storedMobile = route.params?.mobile ?? '';
  const [mobile, setMobile] = useState(storedMobile);
  const [mpin, setMpin]     = useState('');
  const [mpinErr, setMpinErr] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, deviceId, biometricOptedIn, refreshToken, setBiometricOptedIn } = useAuthStore();
  const mobileRef = useRef<TextInput>(null);
  const { check: checkBiometric } = useBiometricPermission();

  // Auto-navigate to BiometricScreen if user has opted in and has a stored refresh token.
  useEffect(() => {
    const maybeRedirect = async () => {
      if (!biometricOptedIn) {
        void logBiometricServer('mpin_gate', 'SKIP', 'not_opted_in');
        return;
      }
      // Need a mobile to pass to BiometricScreen for fallback
      const mob = storedMobile || mobile;
      if (!mob) {
        void logBiometricServer('mpin_gate', 'SKIP', 'no_mobile');
        return;
      }
      const hasRefresh = Boolean(refreshToken);
      void logBiometricServer('mpin_gate', 'CHECK', `has_refresh=${hasRefresh}`);
      // Check device supports biometrics before navigating
      const supported = await checkBiometric();
      if (supported) {
        void logBiometricServer('mpin_gate', 'OK', 'navigate_biometric');
        navigation.replace('Biometric', { mobile: mob });
      } else {
        void logBiometricServer('mpin_gate', 'SKIP', 'device_not_supported');
      }
    };
    maybeRedirect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      const { access_token, refresh_token, customer_name, role_code, biometric_enabled } = res.data.data;

      await login(
        { access_token, refresh_token },
        customer_name ?? '',
        role_code ?? 'CUSTOMER',
        mobile,
      );

      // Sync biometric opt-in from server flag on every login
      if ((biometric_enabled ?? 0) === 1 && !biometricOptedIn) {
        await setBiometricOptedIn(true);
      }

      // First-time biometric opt-in prompt (only if device supports it and not yet opted in)
      if (!biometricOptedIn && (biometric_enabled ?? 0) === 0) {
        const supported = await checkBiometric();
        if (supported) {
          Alert.alert(
            'Enable Fingerprint Login?',
            'Log in faster next time using your fingerprint instead of your MPIN.',
            [
              { text: 'Not Now', style: 'cancel' },
              {
                text: 'Enable',
                onPress: async () => {
                  try {
                    await updateBiometricEnabled(true);
                    await setBiometricOptedIn(true);
                  } catch {
                    // Non-critical — user can enable from Settings later
                  }
                },
              },
            ],
          );
        }
      }
    } catch (e: any) {
      const msg = resolveAuthErrorMessage(e, 'Login failed');
      setMpinErr(msg);

      if (shouldOfferOtpRecovery(e)) {
        Alert.alert(
          'Account Not Available',
          msg,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Login with OTP',
              onPress: () => navigation.navigate('OTPEntry', { mobile: mobile || undefined }),
            },
          ],
        );
      }
    } finally {
      setMpin('');
      setLoading(false);
    }
  };

  return (
    <AuthKeyboardScreen contentStyle={styles.content}>
      <BrandHeader />
      <Text style={styles.title}>Welcome Back</Text>
      <Text style={styles.subtitle}>Enter your MPIN to log in</Text>

      {!storedMobile ? (
        <>
          <Text style={styles.label}>Mobile Number</Text>
          <TextInput
            ref={mobileRef}
            style={styles.input}
            value={mobile}
            onChangeText={(t) => { setMobile(t.replace(/\D/g, '')); setMpinErr(''); }}
            keyboardType="number-pad"
            maxLength={10}
            placeholder="10-digit mobile"
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="done"
            accessibilityLabel="Mobile number input"
            importantForAutofill="yes"
            textContentType="telephoneNumber"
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
      <Text style={styles.mpinHint}>Tap the dots if the keyboard is hidden</Text>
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

      <LegalFooter
        onOpenLegal={(contentKey) => navigation.navigate('LegalContent', { contentKey })}
      />
    </AuthKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  content:       { paddingTop: 8 },
  title:         { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 4, marginTop: 8 },
  subtitle:      { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 24 },
  maskedMobile:  { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 24, letterSpacing: 2 },
  label:         { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  input:         {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14,
    fontSize: 16, color: COLORS.text, backgroundColor: COLORS.white, marginBottom: 16, letterSpacing: 2,
  },
  mpinHint:      { fontSize: 11, color: COLORS.textMuted, textAlign: 'center', marginTop: -4, marginBottom: 4 },
  fieldError:    { color: COLORS.danger, fontSize: 12, marginTop: 4, textAlign: 'center' },
  btn:           { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 20 },
  btnDisabled:   { opacity: 0.6 },
  btnText:       { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  links:         { marginTop: 20, gap: 12, alignItems: 'center' },
  link:          { color: COLORS.primary, fontSize: 14 },
});
