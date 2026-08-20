import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { sendOtp } from '../../api/authApi';
import { COLORS } from '../../constants/colors';
import { extractDevOtp } from '../../utils/devOtp';
import { logApiError } from '../../utils/apiError';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTPEntry'>;

export default function OTPEntryScreen({ navigation }: Props) {
  const [mobile, setMobile]   = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef              = useRef<TextInput>(null);

  // Auto-focus on mount
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 200);
    return () => clearTimeout(t);
  }, []);

  const validate = (): boolean => {
    if (!/^\d{10}$/.test(mobile)) {
      setError('Enter a valid 10-digit mobile number');
      return false;
    }
    setError('');
    return true;
  };

  const handleSend = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await sendOtp(mobile);
      const devOtp = extractDevOtp(res);
      navigation.navigate('OTPVerify', { mobile, devOtp });
    } catch (e: any) {
      logApiError(e, 'auth/sendOtp');
      setError(e?.response?.data?.message ?? e?.message ?? 'Failed to send OTP');
    } finally {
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
        <Text style={styles.title}>Customer Portal</Text>
        <Text style={styles.subtitle}>Enter your registered mobile number to receive an OTP.</Text>

        <Text style={styles.label}>Mobile Number</Text>
        <TextInput
          ref={inputRef}
          style={[styles.input, error ? styles.inputError : null]}
          value={mobile}
          onChangeText={(t) => { setMobile(t.replace(/\D/g, '')); setError(''); }}
          keyboardType="number-pad"
          maxLength={10}
          placeholder="10-digit mobile"
          placeholderTextColor={COLORS.textMuted}
          returnKeyType="done"
          onSubmitEditing={handleSend}
          accessibilityLabel="Mobile number input"
          accessibilityHint="Enter your 10-digit registered mobile number"
          importantForAutofill="yes"
          textContentType="telephoneNumber"
        />
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleSend}
          disabled={loading}
          accessibilityLabel="Send OTP button"
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.btnText}>Send OTP</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          accessibilityLabel="Back to MPIN login"
          accessibilityRole="button"
          style={styles.backBtn}
        >
          <Text style={styles.backText}>← Back to MPIN login</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper:     { flex: 1, backgroundColor: COLORS.background },
  container:   { flex: 1, justifyContent: 'center', padding: 28 },
  brand:       { fontSize: 30, fontWeight: '800', color: COLORS.primary, textAlign: 'center', marginBottom: 2 },
  title:       { fontSize: 15, color: COLORS.textMuted, textAlign: 'center', marginBottom: 40 },
  subtitle:    { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  label:       { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input:       { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 18, color: COLORS.text, backgroundColor: COLORS.white, letterSpacing: 3 },
  inputError:  { borderColor: COLORS.danger },
  fieldError:  { color: COLORS.danger, fontSize: 12, marginTop: 4, marginBottom: 4 },
  btn:         { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 24 },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  backBtn:     { marginTop: 20, alignItems: 'center' },
  backText:    { color: COLORS.primary, fontSize: 13 },
});
