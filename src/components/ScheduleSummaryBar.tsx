import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatCurrency } from '../utils/formatCurrency';
import { computeScheduleStats } from '../utils/scheduleStats';
import { COLORS } from '../constants/colors';
import { EMIStatus } from './StatusBadge';

export interface EMIItem {
  emi_no:              number;
  due_date:            string;
  emi_amount:          number;
  principal:           number | null;
  interest:            number | null;
  balance_after:       number | null;
  amount_paid:         number | null;
  remaining?:          number | null;
  last_payment_date?:  string | null;
  status:              EMIStatus | string;
  emi_code?:           string;
}

interface Props {
  schedule: EMIItem[];
}

function fmtDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ScheduleSummaryBar({ schedule }: Props) {
  const { total, paid, overdue, remaining, overdueAmount } = computeScheduleStats(schedule);

  // Next upcoming EMI due date
  const nextEmi = schedule.find(
    (e) => (e.status ?? '').toUpperCase() === 'UPCOMING' && e.due_date
  );

  return (
    <View style={styles.bar}>
      <Stat label="Total"     value={String(total)}            color={COLORS.text} />
      <Divider />
      <Stat label="Paid"      value={String(paid)}             color={COLORS.paid} />
      <Divider />
      <Stat label="Overdue"   value={String(overdue)} color={overdue > 0 ? COLORS.overdue : COLORS.text} />
      <Divider />
      <Stat label="Remaining" value={String(remaining)}        color={COLORS.primary} />

      {nextEmi && (
        <View style={styles.nextDueBox}>
          <Text style={styles.nextDueLabel}>Next EMI Due</Text>
          <Text style={styles.nextDueDate}>{fmtDate(nextEmi.due_date)}</Text>
        </View>
      )}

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

  nextDueBox:    { flexBasis: '100%', marginTop: 10, backgroundColor: '#eff6ff', borderRadius: 8, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nextDueLabel:  { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  nextDueDate:   { fontSize: 13, color: COLORS.primary, fontWeight: '800' },

  overdueBox:    { flexBasis: '100%', marginTop: 6, backgroundColor: '#fff5f5', borderRadius: 8, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overdueLabel:  { fontSize: 12, color: COLORS.overdue, fontWeight: '600' },
  overdueAmount: { fontSize: 15, color: COLORS.overdue, fontWeight: '800' },
});
