import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

interface Props {
  label:    string;
  value:    string;
  color?:   string;
  onPress?: () => void;
  subLabel?: string;
}

/**
 * A single summary metric tile for the Dashboard header row.
 * When `onPress` is provided the tile becomes tappable (e.g. Next EMI → PayQR).
 */
export default function SummaryTile({ label, value, color, onPress, subLabel }: Props) {
  const Wrapper = onPress ? TouchableOpacity : View;
  const wrapperProps = onPress
    ? {
        onPress,
        activeOpacity: 0.8,
        accessibilityLabel: `${label}: ${value}`,
        accessibilityRole: 'button' as const,
        accessibilityHint: 'Tap to pay',
      }
    : {
        accessibilityLabel: `${label}: ${value}`,
      };

  return (
    <Wrapper style={styles.tile} {...(wrapperProps as any)}>
      <Text style={styles.label} numberOfLines={1}>{label}</Text>
      <Text
        style={[styles.value, color ? { color } : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {subLabel ? <Text style={styles.subLabel} numberOfLines={1}>{subLabel}</Text> : null}
      {onPress && <Text style={styles.tapHint}>Tap to pay ›</Text>}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  tile:     {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    minWidth: 0,
  },
  label:    { fontSize: 11, color: COLORS.textMuted, marginBottom: 4, textAlign: 'center' },
  value:    { fontSize: 15, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  subLabel: { fontSize: 10, color: COLORS.textMuted, marginTop: 2, textAlign: 'center' },
  tapHint:  { fontSize: 10, color: COLORS.primary, marginTop: 4 },
});
