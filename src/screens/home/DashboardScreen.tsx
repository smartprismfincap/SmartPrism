import React, { useMemo } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoans } from '../../api/loanApi';
import { useAuthStore, VerifyLoan } from '../../stores/authStore';
import { formatCurrency } from '../../utils/formatCurrency';
import { loanTypeLabel } from '../../utils/loanTypeLabel';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'Dashboard'>;

export default function DashboardScreen({ navigation }: Props) {
  const { customerName, customer, verifyLoans } = useAuthStore();

  // Try fetching full loans from /loans API; fall back to verifyLoans on error
  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ['loans'],
    queryFn: () => getLoans().then((r) => r.data.data),
    retry: 1,
  });

  const apiLoans = data?.loans ?? [];

  // Use API loans if available; otherwise fall back to verify-time snapshot
  const loans: VerifyLoan[] = useMemo(() => {
    if (apiLoans.length > 0) return apiLoans;
    return verifyLoans;
  }, [apiLoans, verifyLoans]);

  // ── Customer info card ───────────────────────────────────────────────────
  const CustomerCard = customer ? (
    <View style={styles.customerCard}>
      <Text style={styles.customerName}>{customer.name}</Text>
      {customer.phone ? <Text style={styles.customerDetail}>Phone: {customer.phone}</Text> : null}
      {customer.email ? <Text style={styles.customerDetail}>Email: {customer.email}</Text> : null}
      {customer.address ? <Text style={styles.customerDetail}>Address: {customer.address}</Text> : null}
      {customer.pan ? <Text style={styles.customerDetail}>PAN: {customer.pan}</Text> : null}
      {customer.aadhaar ? <Text style={styles.customerDetail}>Aadhaar: {customer.aadhaar}</Text> : null}
    </View>
  ) : null;

  // ── Header ───────────────────────────────────────────────────────────────
  const ListHeader = (
    <>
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

      {CustomerCard}

      <View style={styles.tilesRow}>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>{loans.length}</Text>
          <Text style={styles.tileLabel}>Active Loans</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>
            {formatCurrency(loans.reduce((s, l) => s + (l.sanction_amount || 0), 0))}
          </Text>
          <Text style={styles.tileLabel}>Total Sanctioned</Text>
        </View>
      </View>

      {isError && verifyLoans.length > 0 && (
        <Text style={styles.fallbackNote}>Showing data from login. Pull to refresh.</Text>
      )}

      <Text style={styles.sectionTitle}>Your Loans</Text>
    </>
  );

  if (isLoading && verifyLoans.length === 0) {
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
      renderItem={({ item }) => <LoanRow loan={item} />}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
    />
  );
}

// ── Loan card (works with VerifyLoan shape) ──────────────────────────────────
function LoanRow({ loan }: { loan: VerifyLoan }) {
  return (
    <View style={styles.loanCard}>
      <View style={styles.loanHeader}>
        <Text style={styles.loanType}>{loanTypeLabel(loan.loan_type)}</Text>
        <Text style={styles.loanNo}>{loan.loan_account_no || loan.loan_no || loan.application_code}</Text>
      </View>

      <View style={styles.loanGrid}>
        <LoanField label="Sanctioned" value={formatCurrency(loan.sanction_amount)} />
        <LoanField label="EMI" value={formatCurrency(loan.emi_amount)} />
        <LoanField label="Interest" value={`${loan.interest_rate}%`} />
        <LoanField label="Tenure" value={`${loan.loan_term} months`} />
      </View>

      {loan.application_date ? (
        <Text style={styles.loanDate}>Applied: {loan.application_date}</Text>
      ) : null}
    </View>
  );
}

function LoanField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.loanFieldCell}>
      <Text style={styles.loanFieldLabel}>{label}</Text>
      <Text style={styles.loanFieldValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list:          { paddingBottom: 32 },
  centered:      { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  header:        { backgroundColor: COLORS.primary, padding: 20, paddingTop: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  welcomeLabel:  { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  welcomeName:   { color: COLORS.white, fontSize: 20, fontWeight: '800', maxWidth: 240 },
  settingsBtn:   { padding: 4 },
  settingsIcon:  { fontSize: 24 },

  customerCard:  { backgroundColor: COLORS.white, margin: 16, borderRadius: 12, padding: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6 },
  customerName:  { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  customerDetail:{ fontSize: 13, color: COLORS.textMuted, marginBottom: 3 },

  tilesRow:      { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 8, backgroundColor: COLORS.background },
  tile:          { flex: 1, backgroundColor: COLORS.white, borderRadius: 10, padding: 14, alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4 },
  tileValue:     { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  tileLabel:     { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },

  fallbackNote:  { fontSize: 11, color: COLORS.warning, textAlign: 'center', paddingVertical: 6 },

  sectionTitle:  { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },

  loanCard:      { backgroundColor: COLORS.white, marginHorizontal: 16, borderRadius: 12, padding: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  loanHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  loanType:      { fontSize: 15, fontWeight: '700', color: COLORS.text },
  loanNo:        { fontSize: 11, color: COLORS.textMuted },
  loanGrid:      { flexDirection: 'row', flexWrap: 'wrap' },
  loanFieldCell: { width: '50%', marginBottom: 8 },
  loanFieldLabel:{ fontSize: 11, color: COLORS.textMuted },
  loanFieldValue:{ fontSize: 14, fontWeight: '700', color: COLORS.text },
  loanDate:      { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },

  emptyBox:      { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
  emptyIcon:     { fontSize: 48, marginBottom: 12 },
  emptyText:     { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyHint:     { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
});
