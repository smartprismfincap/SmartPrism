import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { sendOtp, verifyOtp } from '../../api/auth';
import { COLORS } from '../../constants/colors';
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTP'>;

export default function OTPScreen({ navigation }: Props) {
  const [mobile, setMobile]     = useState('');
  const [otp, setOtp]           = useState('');
  const [step, setStep]         = useState<'mobile' | 'otp'>('mobile');
  const [loading, setLoading]   = useState(false);

  const handleSendOtp = async () => {
    if (!/^\d{10}$/.test(mobile)) {
      Toast.show({ type: 'error', text1: 'Enter a valid 10-digit mobile number' });
      return;
    }
    setLoading(true);
    try {
      await sendOtp(mobile);
      setStep('otp');
      Toast.show({ type: 'success', text1: 'OTP sent successfully' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message ?? 'Failed to send OTP' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      Toast.show({ type: 'error', text1: 'Enter the 6-digit OTP' });
      return;
    }
    setLoading(true);
    try {
      const res = await verifyOtp(mobile, otp);
      const { otp_token, is_registered } = res.data.data;
      if (is_registered) {
        navigation.replace('MPINLogin', { mobile });
      } else {
        navigation.replace('Register', { mobile, otp_token });
      }
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message ?? 'Invalid OTP' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.title}>Smart Prism</Text>
      <Text style={styles.subtitle}>Customer Portal</Text>

      {step === 'mobile' ? (
        <>
          <Text style={styles.label}>Mobile Number</Text>
          <TextInput
            style={styles.input}
            value={mobile}
            onChangeText={setMobile}
            keyboardType="number-pad"
            maxLength={10}
            placeholder="10-digit mobile"
            placeholderTextColor={COLORS.textMuted}
          />
          <TouchableOpacity style={styles.btn} onPress={handleSendOtp} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send OTP</Text>}
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.label}>Enter OTP sent to XXXXXX{mobile.slice(-4)}</Text>
          <TextInput
            style={styles.input}
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            maxLength={6}
            secureTextEntry
            placeholder="6-digit OTP"
            placeholderTextColor={COLORS.textMuted}
          />
          <TouchableOpacity style={styles.btn} onPress={handleVerifyOtp} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify OTP</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep('mobile')}>
            <Text style={styles.link}>Change mobile number</Text>
          </TouchableOpacity>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', padding: 24 },
  title:      { fontSize: 28, fontWeight: '700', color: COLORS.primary, textAlign: 'center', marginBottom: 4 },
  subtitle:   { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 40 },
  label:      { fontSize: 14, color: COLORS.text, marginBottom: 8 },
  input:      { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, fontSize: 16, color: COLORS.text, backgroundColor: COLORS.white, marginBottom: 16 },
  btn:        { backgroundColor: COLORS.primary, borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 12 },
  btnText:    { color: COLORS.white, fontSize: 16, fontWeight: '600' },
  link:       { color: COLORS.primary, textAlign: 'center', marginTop: 8 },
});
