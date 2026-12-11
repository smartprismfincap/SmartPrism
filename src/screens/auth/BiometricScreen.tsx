import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { useBiometricPermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../stores/authStore';
import { COLORS } from '../../constants/colors';
import BrandHeader from '../../components/BrandHeader';
import { logBiometricServer } from '../../utils/biometricServerLog';

type Props = NativeStackScreenProps<AuthStackParamList, 'Biometric'>;

export default function BiometricScreen({ route, navigation }: Props) {
  const { mobile } = route.params;
  const { authenticate } = useBiometricPermission();
  const { biometricLogin, setBiometricOptedIn, registeredMobile } = useAuthStore();

  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'failed'>('idle');
  const [message, setMessage] = useState('Touch the fingerprint sensor to log in');
  const didAutoTrigger = useRef(false);

  // Auto-trigger the biometric prompt once on mount
  useEffect(() => {
    void logBiometricServer('screen', 'OPEN', `mobile_suffix=${mobile.slice(-4)}`);
    if (!didAutoTrigger.current) {
      didAutoTrigger.current = true;
      const timer = setTimeout(() => tryAuth(), 400); // slight delay for screen render
      return () => clearTimeout(timer);
    }
  }, []);

  const tryAuth = async () => {
    setStatus('scanning');
    setMessage('Scanning…');

    const biometricOk = await authenticate('Log in to Smart Prism');

    if (!biometricOk) {
      void logBiometricServer('flow', 'FAIL', 'local_auth_rejected');
      setStatus('failed');
      setMessage('Fingerprint not recognised. Try again or use your MPIN.');
      return;
    }

    // Biometric passed — exchange stored refresh token for a new JWT
    setMessage('Verifying…');
    const loginOk = await biometricLogin();

    if (loginOk) {
      void logBiometricServer('flow', 'OK', 'session_restored');
      setStatus('success');
      setMessage('Authenticated!');
      // RootNavigator will detect isAuthenticated=true and switch to AppStack automatically.
    } else {
      void logBiometricServer('flow', 'FAIL', 'token_refresh_failed');
      // Refresh token has expired or was revoked — disable biometric and force MPIN
      await setBiometricOptedIn(false);
      setStatus('failed');
      setMessage('Session expired. Please log in with your MPIN.');
      setTimeout(() => navigation.replace('MPINLogin', { mobile }), 1500);
    }
  };

  const goToMpin = () => navigation.replace('MPINLogin', { mobile });

  return (
    <View style={styles.container}>
      <BrandHeader />

      <View style={styles.body}>
        {/* Fingerprint icon */}
        <View style={[
          styles.iconCircle,
          status === 'scanning' && styles.iconCircleActive,
          status === 'success'  && styles.iconCircleSuccess,
          status === 'failed'   && styles.iconCircleFailed,
        ]}>
          {status === 'scanning' ? (
            <ActivityIndicator size="large" color={COLORS.primary} />
          ) : (
            <Ionicons
              name="finger-print-outline"
              size={56}
              color={
                status === 'success' ? COLORS.success
                : status === 'failed'  ? COLORS.danger
                : COLORS.primary
              }
            />
          )}
        </View>

        <Text style={styles.title}>Biometric Login</Text>
        <Text style={styles.message}>{message}</Text>

        {/* Retry button — shown after failure */}
        {status === 'failed' && (
          <TouchableOpacity style={styles.retryBtn} onPress={tryAuth}>
            <Ionicons name="refresh-outline" size={16} color={COLORS.white} style={{ marginRight: 6 }} />
            <Text style={styles.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Footer — always show MPIN fallback */}
      <View style={styles.footer}>
        <TouchableOpacity onPress={goToMpin} accessibilityRole="button" accessibilityLabel="Use MPIN instead">
          <Text style={styles.mpinLink}>
            <Ionicons name="keypad-outline" size={13} /> Use MPIN instead
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: COLORS.background, padding: 24 },
  body:             { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  iconCircle:       {
    width: 110, height: 110, borderRadius: 55,
    backgroundColor: COLORS.white,
    borderWidth: 2, borderColor: COLORS.border,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  iconCircleActive:  { borderColor: COLORS.primary },
  iconCircleSuccess: { borderColor: '#22c55e' },
  iconCircleFailed:  { borderColor: COLORS.danger },
  title:            { fontSize: 22, fontWeight: '700', color: COLORS.text },
  message:          { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', paddingHorizontal: 32 },
  retryBtn:         {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.primary, borderRadius: 10,
    paddingVertical: 12, paddingHorizontal: 28, marginTop: 8,
  },
  retryBtnText:     { color: COLORS.white, fontWeight: '600', fontSize: 15 },
  footer:           { alignItems: 'center', paddingBottom: 8 },
  mpinLink:         { color: COLORS.primary, fontSize: 14 },
});
