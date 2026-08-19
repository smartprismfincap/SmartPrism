import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { useBiometricPermission } from '../../hooks/usePermission';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Biometric'>;

export default function BiometricScreen({ route, navigation }: Props) {
  const { mobile } = route.params;
  const { authenticate } = useBiometricPermission();

  useEffect(() => { tryAuth(); }, []);

  const tryAuth = async () => {
    const ok = await authenticate('Confirm your identity');
    if (!ok) navigation.replace('MPINLogin', { mobile });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Biometric Login</Text>
      <Text style={styles.sub}>Authenticating…</Text>
      <TouchableOpacity onPress={() => navigation.replace('MPINLogin', { mobile })}>
        <Text style={styles.link}>Use MPIN instead</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title:     { fontSize: 22, fontWeight: '700', color: COLORS.primary, marginBottom: 12 },
  sub:       { color: COLORS.textMuted, marginBottom: 32 },
  link:      { color: COLORS.primary },
});
