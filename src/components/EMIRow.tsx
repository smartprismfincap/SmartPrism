import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, UIManager, Platform, LayoutAnimation,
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
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

interface Props {
  item:        EMIItem;
  onPay:       (emiCode: string, amount: number) => void;
}

export default function EMIRow({ item, onPay }: Props) {
  const [expanded, setExpanded] = useState(false);
  const status = (item.status ?? 'UPCOMING').toUpperCase();

  const remainingDue = Math.max(
    0,
    Number(item.emi_amount ?? 0) - Number(item.amount_paid ?? 0)
  );
  const canPay = (status === 'OVERDUE' || status === 'PARTIAL') && remainingDue > 0;

  const toggle = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: ROW_TINT[status] ?? COLORS.white }]}>
      {/* ── Collapsed row ── */}
      <TouchableOpacity
        style={styles.header}
        onPress={toggle}
        activeOpacity={0.8}
        accessibilityLabel={`EMI ${item.emi_number}, ${formatDate(item.payment_date)}, ${item.status}`}
        accessibilityRole="button"
        accessibilityHint={expanded ? 'Tap to collapse' : 'Tap to expand details'}
      >
        <View style={styles.left}>
          <Text style={styles.emiNum}>EMI #{item.emi_number}</Text>
          <Text style={styles.date}>{formatDate(item.payment_date)}</Text>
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
          <DetailRow label="Principal"     value={formatCurrency(item.principal)} />
          <DetailRow label="Interest"      value={formatCurrency(item.interest)} />
          <DetailRow label="Balance After" value={formatCurrency(item.balance_after)} />
          {Number(item.amount_paid ?? 0) > 0 && (
            <DetailRow
              label="Amount Paid"
              value={formatCurrency(item.amount_paid)}
              valueColor={COLORS.paid}
            />
          )}
          {(status === 'PARTIAL' || status === 'OVERDUE') && (
            <DetailRow
              label="Remaining Due"
              value={formatCurrency(remainingDue)}
              valueColor={COLORS.overdue}
              bold
            />
          )}

          {canPay && item.emi_code && (
            <TouchableOpacity
              style={styles.payBtn}
              onPress={() => onPay(item.emi_code!, remainingDue)}
              accessibilityLabel={`Pay remaining ${formatCurrency(remainingDue)} for EMI ${item.emi_number}`}
              accessibilityRole="button"
            >
              <Text style={styles.payBtnText}>Pay ₹{remainingDue.toLocaleString('en-IN')} →</Text>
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
  label: string;
  value: string;
  valueColor?: string;
  bold?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[
        styles.detailValue,
        valueColor ? { color: valueColor } : null,
        bold ? { fontWeight: '800' } : null,
      ]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:  { borderRadius: 10, marginBottom: 0, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  header:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },

  left:       { flex: 1 },
  emiNum:     { fontSize: 14, fontWeight: '700', color: COLORS.text },
  date:       { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },

  right:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  amount:     { fontSize: 14, fontWeight: '700', color: COLORS.text },
  chevron:    { fontSize: 10, color: COLORS.textMuted, width: 12, textAlign: 'center' },

  // Detail section
  detail:     { borderTopWidth: 1, borderTopColor: COLORS.border, padding: 14, gap: 8 },
  detailRow:  { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel:{ fontSize: 12, color: COLORS.textMuted },
  detailValue:{ fontSize: 12, fontWeight: '600', color: COLORS.text },

  // Pay button inside expanded row
  payBtn:     { marginTop: 8, backgroundColor: COLORS.primary, borderRadius: 8, padding: 10, alignItems: 'center' },
  payBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
