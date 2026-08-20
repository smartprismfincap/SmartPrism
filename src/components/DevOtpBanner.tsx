import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

type Props = {
  otp?: string;
  onUse?: () => void;
};

export default function DevOtpBanner({ otp, onUse }: Props) {
  if (!otp) return null;

  return (
    <View style={styles.box}>
      <Text style={styles.label}>Development OTP</Text>
      <Text style={styles.otp}>{otp}</Text>
      {onUse ? (
        <TouchableOpacity onPress={onUse} accessibilityRole="button" accessibilityLabel="Use development OTP">
          <Text style={styles.useLink}>Tap to fill OTP</Text>
        </TouchableOpacity>
      ) : null}
      <Text style={styles.note}>Also saved in server log: writable/logs/otp/otp-YYYY-MM-DD.log</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#fff8e1',
    borderColor: '#ffc107',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#856404',
    marginBottom: 4,
  },
  otp: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 8,
    textAlign: 'center',
    marginVertical: 4,
  },
  useLink: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  note: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
});
