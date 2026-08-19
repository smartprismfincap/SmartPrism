import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoanDetail } from '../../api/loanApi';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency } from '../../utils/formatCurrency';
import { loanTypeLabel } from '../../utils/loanTypeLabel';
import StatusBadge from '../../components/StatusBadge';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'LoanDetail'>;

function fmt(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysUntil(dateStr: string | null | undefined): number {
  if (!dateStr) return Infinity;
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86_400_000);
}

export default function LoanDetailScreen({ route, navigation }: Props) {
  const { applicationCode } = route.params;
  const { roleCode }        = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['loan', applicationCode],
    queryFn:  () => getLoanDetail(applicationCode).then((r) => r.data.data),
  });

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const loan = data?.loan ?? {};

  // "Pay Now" guard: overdue OR upcoming within 30 days AND not restricted
  const hasOverdue     = Number(loan.overdue_count ?? 0) > 0;
  const dueWithin30    = daysUntil(loan.next_emi_date) <= 30;
  const canPay         = (hasOverdue || dueWithin30) && roleCode !== 'RESTRICTED_CUSTOMER';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>

      {/* ── Loan identity ── */}
      <View style={styles.identityRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.productName}>{loan.product_name ?? loanTypeLabel(loan.loan_type)}</Text>
          <Text style={styles.loanNo}>A/C: {loan.loan_no ?? loan.application_code}</Text>
        </View>
        <StatusBadge status={loan.status ?? 'UPCOMING'} />
      </View>

      {/* ── Summary card ── */}
      <View style={styles.card}>
        <InfoRow label="Loan Type"        value={loanTypeLabel(loan.loan_type)} />
        <InfoRow label="Disbursed Amount" value={formatCurrency(loan.loan_amount)} />
        <InfoRow label="Tenure"           value={loan.tenure ? `${loan.tenure} months` : '—'} />
        <InfoRow label="Interest Rate"    value={loan.interest_rate ? `${loan.interest_rate}% p.a.` : '—'} />
        <InfoRow label="Monthly EMI"      value={formatCurrency(loan.emi_amount)} />
        <InfoRow label="Disbursement Date" value={fmt(loan.disbursement_date)} />
        <InfoRow label="Total Paid"       value={formatCurrency(loan.total_paid)} valueColor={COLORS.paid} />
        <InfoRow
          label="Outstanding"
          value={formatCurrency(loan.outstanding)}
          valueColor={hasOverdue ? COLORS.overdue : COLORS.primary}
          last
        />
      </View>

      {/* ── EMI quick stats ── */}
      <View style={styles.statsRow}>
        <StatBox label="Total EMIs"   value={String(loan.total_emis ?? 0)} />
        <StatBox label="Paid"         value={String(loan.emis_paid ?? 0)}   color={COLORS.paid} />
        <StatBox label="Overdue"      value={String(loan.overdue_count ?? 0)} color={Number(loan.overdue_count) > 0 ? COLORS.overdue : COLORS.text} />
        <StatBox label="Remaining"    value={String(Math.max(0, (loan.total_emis ?? 0) - (loan.emis_paid ?? 0)))} color={COLORS.primary} />
      </View>

      {/* ── Action buttons ── */}
      <TouchableOpacity
        style={styles.btnSecondary}
        onPress={() => navigation.push('Schedule', { applicationCode })}
        accessibilityLabel="View EMI Schedule"
        accessibilityRole="button"
      >
        <Text style={styles.btnSecondaryText}>📅  View EMI Schedule</Text>
      </TouchableOpacity>

      {canPay && (
        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => navigation.push('PayQR', {
            applicationCode,
            loanNo:          loan.loan_no ?? loan.application_code,
            suggestedAmount: hasOverdue ? undefined : (loan.emi_amount ?? undefined),
          })}
          accessibilityLabel="Pay Now via UPI"
          accessibilityRole="button"
        >
          <Text style={styles.btnPrimaryText}>
            {hasOverdue ? '⚠  Pay Overdue EMI' : '💳  Pay via UPI'}
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.historyLink}
        onPress={() => navigation.push('Receipts', {
          applicationCode,
          loanNo: loan.loan_no ?? loan.application_code,
        })}
        accessibilityLabel="View payment history"
        accessibilityRole="button"
      >
        <Text style={styles.historyLinkText}>🧾  Payment History</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────
function InfoRow({
  label, value, valueColor, last,
}: {
  label: string; value: string; valueColor?: string; last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: COLORS.background },
  content:     { padding: 16, gap: 14, paddingBottom: 36 },
  centered:    { flex: 1, justifyContent: 'center', alignItems: 'center' },

  identityRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingBottom: 4 },
  productName: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 2 },
  loanNo:      { fontSize: 12, color: COLORS.textMuted },

  card:        { backgroundColor: COLORS.white, borderRadius: 14, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6 },
  row:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11 },
  rowBorder:   { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  rowLabel:    { fontSize: 13, color: COLORS.textMuted },
  rowValue:    { fontSize: 13, fontWeight: '700', color: COLORS.text, maxWidth: '55%', textAlign: 'right' },

  statsRow:    { flexDirection: 'row', gap: 8 },
  statBox:     { flex: 1, backgroundColor: COLORS.white, borderRadius: 10, padding: 12, alignItems: 'center', elevation: 1 },
  statValue:   { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statLabel:   { fontSize: 10, color: COLORS.textMuted, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.4 },

  historyLink:      { alignItems: 'center', paddingVertical: 10 },
  historyLinkText:  { color: COLORS.primary, fontSize: 14, fontWeight: '600' },

  btnSecondary:     { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center' },
  btnSecondaryText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
  btnPrimary:       { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center' },
  btnPrimaryText:   { color: '#fff', fontSize: 15, fontWeight: '700' },
});
