import React, { useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  UIManager, Platform, LayoutAnimation,
} from 'react-native';
import StatusBadge from './StatusBadge';
import { EMIItem } from './ScheduleSummaryBar';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const ROW_TINT: Record<string, string> = {
  OVERDUE:  '#fff5f5',
  PARTIAL:  '#fffaf0',
  PAID:     '#f0fff4',
  UPCOMING: COLORS.white,
};

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysFromNow(dateStr: string): number {
  if (!dateStr) return NaN;
  const diff = new Date(dateStr).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.ceil(diff / 86_400_000);
}

interface Props {
  item:  EMIItem;
  onPay: (emiCode: string, amount: number) => void;
}

export default function EMIRow({ item, onPay }: Props) {
  const [expanded, setExpanded] = React.useState(false);
  const status = (item.status ?? 'UPCOMING').toUpperCase();

  const amountPending = Math.max(
    0,
    item.remaining != null
      ? Number(item.remaining)
      : Number(item.emi_amount ?? 0) - Number(item.amount_paid ?? 0)
  );
  const canPay = status !== 'PAID' && amountPending > 0;

  const days    = daysFromNow(item.due_date);
  const isOverdueStatus = status === 'OVERDUE' || status === 'PARTIAL';
  const dayChip = isOverdueStatus && !isNaN(days) && days < 0
    ? { label: `${Math.abs(days)}d overdue`, color: COLORS.overdue, bg: '#fff0f0' }
    : status === 'UPCOMING' && !isNaN(days) && days >= 0 && days <= 30
    ? { label: days === 0 ? 'Due today' : `Due in ${days}d`, color: '#b45309', bg: '#fffbeb' }
    : null;

  const toggle = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: ROW_TINT[status] ?? COLORS.white }]}>
      {/* ── Collapsed header ── */}
      <TouchableOpacity
        style={styles.header}
        onPress={toggle}
        activeOpacity={0.8}
        accessibilityLabel={`EMI ${item.emi_no}, due ${formatDate(item.due_date)}, ${item.status}`}
        accessibilityRole="button"
        accessibilityHint={expanded ? 'Tap to collapse' : 'Tap to expand details'}
      >
        <View style={styles.left}>
          <Text style={styles.dueDate}>{formatDate(item.due_date)}</Text>
          <Text style={styles.emiNum}>EMI #{item.emi_no}</Text>
          {dayChip && (
            <View style={[styles.dayChip, { backgroundColor: dayChip.bg }]}>
              <Text style={[styles.dayChipText, { color: dayChip.color }]}>{dayChip.label}</Text>
            </View>
          )}
        </View>

        <View style={styles.right}>
          <StatusBadge status={item.status} small />
          <Text style={styles.amount}>{formatCurrency(item.emi_amount)}</Text>
          <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
        </View>
      </TouchableOpacity>

      {/* ── Expanded detail ── */}
      {expanded && (
        <View style={styles.detail}>
          <DetailRow
            label="Last Payment Date"
            value={item.last_payment_date ? formatDate(item.last_payment_date) : '—'}
            valueColor={item.last_payment_date ? COLORS.paid : undefined}
          />
          <DetailRow
            label="Amount Pending"
            value={formatCurrency(amountPending)}
            valueColor={amountPending > 0 ? (isOverdueStatus ? COLORS.overdue : COLORS.text) : COLORS.paid}
            bold={amountPending > 0}
          />

          {canPay && item.emi_code && (
            <TouchableOpacity
              style={styles.payBtn}
              onPress={() => onPay(item.emi_code!, amountPending)}
              accessibilityLabel={`Pay EMI ${item.emi_no} via UPI`}
              accessibilityRole="button"
            >
              <Text style={styles.payBtnText}>Pay via UPI →</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

function DetailRow({
  label, value, valueColor, bold,
}: {
  label: string; value: string | null | undefined; valueColor?: string; bold?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[
        styles.detailValue,
        valueColor ? { color: valueColor } : null,
        bold       ? { fontWeight: '800' } : null,
      ]}>
        {value ?? '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },

  left:        { flex: 1, gap: 3 },
  dueDate:     { fontSize: 14, fontWeight: '700', color: COLORS.text },
  emiNum:      { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  dayChip:     { alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginTop: 2 },
  dayChipText: { fontSize: 10, fontWeight: '700' },

  right:       { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8 },
  amount:      { fontSize: 14, fontWeight: '700', color: COLORS.text },
  chevron:     { fontSize: 10, color: COLORS.textMuted, width: 12, textAlign: 'center' },

  detail:      { borderTopWidth: 1, borderTopColor: COLORS.border, padding: 14, gap: 8 },
  detailRow:   { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontSize: 12, color: COLORS.textMuted },
  detailValue: { fontSize: 12, fontWeight: '600', color: COLORS.text },

  payBtn:      { marginTop: 8, backgroundColor: COLORS.primary, borderRadius: 8, padding: 10, alignItems: 'center' },
  payBtnText:  { color: '#fff', fontSize: 13, fontWeight: '700' },
});
