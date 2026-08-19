import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';

export interface LoanSummary {
  application_code: string;
  loan_no:          string;
  product_name:     string;
  loan_type:        string;
  loan_amount:      number;
  outstanding:      number;
  next_emi_amount:  number | null;
  next_emi_date:    string | null;
  overdue_count:    number;
  status:           string;
}

interface Props {
  loan:    LoanSummary;
  onPress: () => void;
}

const LOAN_ICON: Record<string, string> = {
  VL:  '🚗',
  HL:  '🏠',
  PL:  '📄',
  GL:  '💰',
  BL:  '🏢',
  LAP: '🏘',
};

function loanIcon(type: string): string {
  return LOAN_ICON[type?.toUpperCase()] ?? '📋';
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function LoanCard({ loan, onPress }: Props) {
  const hasOverdue = loan.overdue_count > 0;

  return (
    <TouchableOpacity
      style={[styles.card, hasOverdue && styles.cardOverdue]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityLabel={`Loan ${loan.loan_no}, ${loan.product_name}, next EMI ${formatDate(loan.next_emi_date)}`}
      accessibilityRole="button"
      accessibilityHint="Tap to view loan details"
    >
      {/* ── Header row ── */}
      <View style={styles.headerRow}>
        <View style={styles.iconBadge}>
          <Text style={styles.icon}>{loanIcon(loan.loan_type)}</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.productName} numberOfLines={1}>{loan.product_name}</Text>
          <Text style={styles.loanNo}>A/C: {loan.loan_no || loan.application_code}</Text>
        </View>
        {hasOverdue && (
          <View style={styles.overdueBadge}>
            <Text style={styles.overdueText}>⚠ {loan.overdue_count} EMI Overdue</Text>
          </View>
        )}
      </View>

      {/* ── Amount row ── */}
      <View style={styles.amountRow}>
        <View style={styles.amountCell}>
          <Text style={styles.amountLabel}>Sanctioned</Text>
          <Text style={styles.amountValue}>{formatCurrency(loan.loan_amount)}</Text>
        </View>
        <View style={[styles.amountCell, { alignItems: 'flex-end' }]}>
          <Text style={styles.amountLabel}>Outstanding</Text>
          <Text style={[styles.amountValue, { color: hasOverdue ? COLORS.overdue : COLORS.text }]}>
            {formatCurrency(loan.outstanding)}
          </Text>
        </View>
      </View>

      {/* ── Next EMI ── */}
      {loan.next_emi_amount != null && (
        <View style={styles.emiRow}>
          <Text style={styles.emiLabel}>Next EMI</Text>
          <Text style={styles.emiValue}>
            {formatCurrency(loan.next_emi_amount)}
            <Text style={styles.emiDate}>{loan.next_emi_date ? `  on ${formatDate(loan.next_emi_date)}` : ''}</Text>
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card:         {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  cardOverdue:  { borderLeftColor: COLORS.overdue },

  // Header
  headerRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconBadge:    { width: 40, height: 40, borderRadius: 20, backgroundColor: '#eef4ff', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  icon:         { fontSize: 20 },
  headerText:   { flex: 1 },
  productName:  { fontSize: 15, fontWeight: '700', color: COLORS.text },
  loanNo:       { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
  overdueBadge: { backgroundColor: '#fff0f0', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: COLORS.overdue },
  overdueText:  { fontSize: 10, fontWeight: '700', color: COLORS.overdue },

  // Amounts
  amountRow:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  amountCell:   { flex: 1 },
  amountLabel:  { fontSize: 11, color: COLORS.textMuted, marginBottom: 2 },
  amountValue:  { fontSize: 14, fontWeight: '700', color: COLORS.text },

  // EMI
  emiRow:       { backgroundColor: COLORS.background, borderRadius: 8, padding: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  emiLabel:     { fontSize: 11, color: COLORS.textMuted },
  emiValue:     { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  emiDate:      { fontSize: 11, fontWeight: '400', color: COLORS.textMuted },
});
