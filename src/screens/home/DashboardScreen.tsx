import React, { useMemo } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoans } from '../../api/loanApi';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency } from '../../utils/formatCurrency';
import LoanCard, { LoanSummary } from '../../components/LoanCard';
import SummaryTile from '../../components/SummaryTile';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'Dashboard'>;

// ── helpers ──────────────────────────────────────────────────────────────────
function daysUntil(dateStr: string | null): number {
  if (!dateStr) return Infinity;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}

function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function DashboardScreen({ navigation }: Props) {
  const { customerName } = useAuthStore();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['loans'],
    queryFn: () => getLoans().then((r) => r.data.data),
  });

  const loans: LoanSummary[] = useMemo(() => data?.loans ?? [], [data]);

  // ── summary calculations ──────────────────────────────────────────────────
  const totalOutstanding = useMemo(
    () => loans.reduce((s, l) => s + (Number(l.outstanding) || 0), 0),
    [loans]
  );

  // Loan with the soonest next_emi_date (ignoring nulls)
  const nextEmiLoan = useMemo(() => {
    return loans
      .filter((l) => l.next_emi_date)
      .sort((a, b) => new Date(a.next_emi_date!).getTime() - new Date(b.next_emi_date!).getTime())[0] ?? null;
  }, [loans]);

  // Pay Now shortcut: show when next EMI ≤ 7 days away OR any loan has overdue
  const urgentLoan = useMemo(() => {
    const overdue = loans.find((l) => l.overdue_count > 0);
    if (overdue) return overdue;
    if (nextEmiLoan && daysUntil(nextEmiLoan.next_emi_date) <= 7) return nextEmiLoan;
    return null;
  }, [loans, nextEmiLoan]);

  // ── header ────────────────────────────────────────────────────────────────
  const ListHeader = (
    <>
      {/* Welcome + Settings */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeLabel}>Welcome back,</Text>
          <Text style={styles.welcomeName} numberOfLines={1}>
            {customerName || 'Customer'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.push('Settings')}
          style={styles.settingsBtn}
          accessibilityLabel="Settings"
          accessibilityRole="button"
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Summary tiles row */}
      <View style={styles.tilesRow}>
        <SummaryTile
          label="Active Loans"
          value={String(loans.length)}
          color={COLORS.primary}
        />
        <SummaryTile
          label="Total Outstanding"
          value={formatCurrency(totalOutstanding)}
          color={COLORS.overdue}
        />
        <SummaryTile
          label="Next EMI"
          value={nextEmiLoan ? formatCurrency(nextEmiLoan.next_emi_amount ?? 0) : '—'}
          subLabel={nextEmiLoan ? formatShortDate(nextEmiLoan.next_emi_date) : undefined}
          color={COLORS.primary}
          onPress={
            nextEmiLoan
              ? () => navigation.push('PayQR', { applicationCode: nextEmiLoan.application_code })
              : undefined
          }
        />
      </View>

      {/* Pay Now shortcut */}
      {urgentLoan && (
        <TouchableOpacity
          style={styles.payNowBanner}
          onPress={() => navigation.push('PayQR', { applicationCode: urgentLoan.application_code })}
          accessibilityLabel={`Pay Now — ${formatCurrency(urgentLoan.next_emi_amount ?? urgentLoan.outstanding)} due ${formatShortDate(urgentLoan.next_emi_date)}`}
          accessibilityRole="button"
        >
          <View>
            <Text style={styles.payNowTitle}>
              {urgentLoan.overdue_count > 0 ? '⚠ Overdue Payment' : '📅 EMI Due Soon'}
            </Text>
            <Text style={styles.payNowSub}>
              {formatCurrency(urgentLoan.next_emi_amount ?? 0)}
              {urgentLoan.next_emi_date ? `  ·  ${formatShortDate(urgentLoan.next_emi_date)}` : ''}
            </Text>
          </View>
          <Text style={styles.payNowCta}>Pay Now ›</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.sectionTitle}>Your Loans</Text>
    </>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={loans}
      keyExtractor={(item) => item.application_code}
      contentContainerStyle={styles.list}
      ListHeaderComponent={ListHeader}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyText}>No active loans found.</Text>
          <Text style={styles.emptyHint}>
            If you have a loan with SPF Finance, it will appear here.
          </Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
      renderItem={({ item }) => (
        <LoanCard
          loan={item}
          onPress={() => navigation.push('LoanDetail', { applicationCode: item.application_code })}
        />
      )}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
    />
  );
}

const styles = StyleSheet.create({
  list:          { paddingBottom: 32 },
  centered:      { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  // Header
  header:        { backgroundColor: COLORS.primary, padding: 20, paddingTop: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  welcomeLabel:  { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  welcomeName:   { color: COLORS.white, fontSize: 20, fontWeight: '800', maxWidth: 240 },
  settingsBtn:   { padding: 4 },
  settingsIcon:  { fontSize: 24 },

  // Tiles
  tilesRow:      { flexDirection: 'row', gap: 10, padding: 16, backgroundColor: COLORS.background },

  // Pay Now
  payNowBanner:  {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#fff8e6',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  payNowTitle:   { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  payNowSub:     { fontSize: 12, color: COLORS.textMuted },
  payNowCta:     { fontSize: 14, fontWeight: '800', color: COLORS.primary },

  // Section
  sectionTitle:  { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Empty
  emptyBox:      { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
  emptyIcon:     { fontSize: 48, marginBottom: 12 },
  emptyText:     { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyHint:     { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
});
