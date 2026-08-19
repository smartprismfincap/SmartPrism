import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';
import { EMIStatus } from './StatusBadge';

export interface EMIItem {
  emi_number:    number;
  payment_date:  string;
  emi_amount:    number;
  principal:     number | null;
  interest:      number | null;
  balance_after: number | null;
  amount_paid:   number | null;
  status:        EMIStatus | string;
  emi_code?:     string;
}

interface Props {
  schedule: EMIItem[];
}

export default function ScheduleSummaryBar({ schedule }: Props) {
  const total    = schedule.length;
  const paid     = schedule.filter((e) => e.status === 'PAID').length;
  const overdue  = schedule.filter((e) => e.status === 'OVERDUE').length;
  const partial  = schedule.filter((e) => e.status === 'PARTIAL').length;
  const remaining = schedule.filter((e) => e.status === 'UPCOMING').length;

  const overdueAmount = schedule
    .filter((e) => e.status === 'OVERDUE' || e.status === 'PARTIAL')
    .reduce((s, e) => {
      const due = Number(e.emi_amount ?? 0) - Number(e.amount_paid ?? 0);
      return s + Math.max(0, due);
    }, 0);

  return (
    <View style={styles.bar}>
      <Stat label="Total"     value={String(total)}   color={COLORS.text} />
      <Divider />
      <Stat label="Paid"      value={String(paid)}    color={COLORS.paid} />
      <Divider />
      <Stat label="Overdue"   value={String(overdue + partial)} color={overdue + partial > 0 ? COLORS.overdue : COLORS.text} />
      <Divider />
      <Stat label="Remaining" value={String(remaining)} color={COLORS.primary} />

      {overdueAmount > 0 && (
        <View style={styles.overdueBox}>
          <Text style={styles.overdueLabel}>Total Overdue</Text>
          <Text style={styles.overdueAmount}>{formatCurrency(overdueAmount)}</Text>
        </View>
      )}
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  bar:           {
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexWrap: 'wrap',
    gap: 0,
  },
  stat:          { alignItems: 'center', flex: 1, minWidth: 56 },
  statValue:     { fontSize: 18, fontWeight: '800' },
  statLabel:     { fontSize: 10, color: COLORS.textMuted, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.4 },
  divider:       { width: 1, height: 32, backgroundColor: COLORS.border },
  overdueBox:    { flexBasis: '100%', marginTop: 10, backgroundColor: '#fff5f5', borderRadius: 8, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overdueLabel:  { fontSize: 12, color: COLORS.overdue, fontWeight: '600' },
  overdueAmount: { fontSize: 15, color: COLORS.overdue, fontWeight: '800' },
});
