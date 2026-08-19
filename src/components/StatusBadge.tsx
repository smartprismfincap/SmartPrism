import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

export type EMIStatus = 'PAID' | 'PARTIAL' | 'OVERDUE' | 'UPCOMING';

const BG: Record<EMIStatus, string> = {
  PAID:     COLORS.paid,
  PARTIAL:  COLORS.partial,
  OVERDUE:  COLORS.overdue,
  UPCOMING: COLORS.upcoming,
};

const LABEL: Record<EMIStatus, string> = {
  PAID:     'Paid',
  PARTIAL:  'Partial',
  OVERDUE:  'Overdue',
  UPCOMING: 'Upcoming',
};

interface Props {
  status: EMIStatus | string;
  small?: boolean;
}

export default function StatusBadge({ status, small = false }: Props) {
  const key = (status ?? 'UPCOMING').toUpperCase() as EMIStatus;
  const bg  = BG[key] ?? COLORS.textMuted;

  return (
    <View
      style={[styles.pill, { backgroundColor: bg }, small && styles.pillSmall]}
      accessibilityLabel={`Status: ${status}`}
    >
      <Text style={[styles.label, small && styles.labelSmall]}>
        {LABEL[key] ?? status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill:       { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  pillSmall:  { paddingHorizontal: 7, paddingVertical: 2 },
  label:      { color: '#fff', fontSize: 12, fontWeight: '700' },
  labelSmall: { fontSize: 10 },
});
