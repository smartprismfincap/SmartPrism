import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Linking,
} from 'react-native';
import Constants from 'expo-constants';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { register } from '../../api/auth';
import { useAuthStore } from '../../stores/authStore';
import { COLORS } from '../../constants/colors';
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ route }: Props) {
  const { mobile, otp_token } = route.params;
  const [dob, setDob]     = useState('');
  const [mpin, setMpin]   = useState('');
  const [mpin2, setMpin2] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();

  const privacyUrl: string =
    (Constants.expoConfig?.extra as any)?.privacyPolicyUrl ?? '';

  const handleRegister = async () => {
    if (!/^\d{4}$/.test(mpin)) {
      Toast.show({ type: 'error', text1: 'MPIN must be exactly 4 digits' });
      return;
    }
    if (mpin !== mpin2) {
      Toast.show({ type: 'error', text1: 'MPINs do not match' });
      return;
    }
    if (!agreed) {
      Toast.show({ type: 'error', text1: 'Please accept the Privacy Policy' });
      return;
    }
    setLoading(true);
    try {
      const res = await register({ mobile, otp_token, dob, mpin });
      const { access_token, refresh_token, customer_name, role_code } = res.data.data;
      await login({ access_token, refresh_token }, customer_name ?? '', role_code ?? 'CUSTOMER');
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message ?? 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>XXXXXX{mobile.slice(-4)}</Text>

        <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
        <TextInput
          style={styles.input}
          value={dob}
          onChangeText={setDob}
          placeholder="1990-01-31"
          placeholderTextColor={COLORS.textMuted}
          maxLength={10}
        />

        <Text style={styles.label}>Set 4-digit MPIN</Text>
        <TextInput
          style={styles.input}
          value={mpin}
          onChangeText={setMpin}
          keyboardType="number-pad"
          maxLength={4}
          secureTextEntry
          placeholder="● ● ● ●"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Confirm MPIN</Text>
        <TextInput
          style={styles.input}
          value={mpin2}
          onChangeText={setMpin2}
          keyboardType="number-pad"
          maxLength={4}
          secureTextEntry
          placeholder="● ● ● ●"
          placeholderTextColor={COLORS.textMuted}
        />

        <TouchableOpacity style={styles.checkRow} onPress={() => setAgreed(!agreed)}>
          <View style={[styles.checkbox, agreed && styles.checkboxChecked]} />
          <Text style={styles.checkLabel}>
            I have read and accept the{' '}
            <Text style={styles.link} onPress={() => Linking.openURL(privacyUrl)}>
              Privacy Policy
            </Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Register</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:      { flexGrow: 1, backgroundColor: COLORS.background, padding: 24, justifyContent: 'center' },
  title:          { fontSize: 24, fontWeight: '700', color: COLORS.primary, textAlign: 'center', marginBottom: 4 },
  subtitle:       { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 32 },
  label:          { fontSize: 14, color: COLORS.text, marginBottom: 6 },
  input:          { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, fontSize: 16, color: COLORS.text, backgroundColor: COLORS.white, marginBottom: 16 },
  btn:            { backgroundColor: COLORS.primary, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 8 },
  btnText:        { color: COLORS.white, fontSize: 16, fontWeight: '600' },
  checkRow:       { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16, gap: 10 },
  checkbox:       { width: 20, height: 20, borderWidth: 2, borderColor: COLORS.primary, borderRadius: 4, marginTop: 1 },
  checkboxChecked:{ backgroundColor: COLORS.primary },
  checkLabel:     { flex: 1, color: COLORS.text, fontSize: 13 },
  link:           { color: COLORS.primary, textDecorationLine: 'underline' },
});
