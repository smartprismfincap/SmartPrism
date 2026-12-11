import React, { useMemo, useEffect } from 'react';
import {
  View, Text, Image, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoans } from '../../api/loanApi';
import { useAuthStore, VerifyLoan } from '../../stores/authStore';
import { useConfigStore } from '../../stores/configStore';
import { formatEmiCurrency } from '../../utils/formatCurrency';
import { loanTypeLabel } from '../../utils/loanTypeLabel';
import { APP_BRAND_NAME, LOGO } from '../../constants/branding';
import { COLORS } from '../../constants/colors';
import { buildLoanNotifications } from '../../utils/loanNotifications';
import { logScreen, logAction } from '../../utils/logger';

type Props = NativeStackScreenProps<AppStackParamList, 'Dashboard'>;

const HEADER_LOGO_SIZE = 40;

function fmtDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function DashboardScreen({ navigation }: Props) {
  const { customer, verifyLoans } = useAuthStore();
  const appBrandName = useConfigStore((s) => s.appBrandName) || APP_BRAND_NAME;

  useEffect(() => { logScreen('DashboardScreen'); }, []);

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ['loans'],
    queryFn: () => getLoans().then((r) => r.data.data),
    retry: 1,
  });

  const apiLoans = data?.loans ?? [];

  const loans: VerifyLoan[] = useMemo(() => {
    if (apiLoans.length > 0) return apiLoans;
    return verifyLoans;
  }, [apiLoans, verifyLoans]);

  const notificationCount = useMemo(
    () => buildLoanNotifications(loans).length,
    [loans],
  );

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

  const ListHeader = (
    <>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoCircle}>
            <Image
              source={LOGO}
              style={styles.headerLogo}
              resizeMode="contain"
              accessibilityLabel={`${appBrandName} logo`}
            />
          </View>
          <Text style={styles.brandName} numberOfLines={2}>{appBrandName}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => { logAction('OPEN_NOTIFICATIONS'); navigation.push('Notifications'); }}
            style={styles.headerIconBtn}
            accessibilityLabel={`Notifications${notificationCount > 0 ? `, ${notificationCount} alerts` : ''}`}
            accessibilityRole="button"
          >
            <Ionicons name="notifications-outline" size={26} color={COLORS.white} />
            {notificationCount > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { logAction('OPEN_SETTINGS'); navigation.push('Settings'); }}
            style={styles.headerIconBtn}
            accessibilityLabel="Account and support"
            accessibilityRole="button"
          >
            <Ionicons name="menu" size={28} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      {CustomerCard}

      {isError && verifyLoans.length > 0 && (
        <View style={styles.fallbackBanner}>
          <Text style={styles.fallbackNote}>⚠  Could not refresh — showing last known data. Pull down to retry.</Text>
        </View>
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
            If you have an active loan, it will appear here.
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
        <LoanRow
          loan={item}
          onPress={() => {
            logAction('OPEN_LOAN_DETAIL', { applicationCode: item.application_code });
            navigation.push('LoanDetail', { applicationCode: item.application_code });
          }}
        />
      )}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
    />
  );
}

function LoanRow({ loan, onPress }: { loan: VerifyLoan; onPress: () => void }) {
  const accountNo = loan.loan_account_no || loan.loan_no || loan.application_code;
  const productLabel = loan.loan_type_label ?? loanTypeLabel(loan.loan_type);
  const tenureMonths = Number(loan.loan_term ?? 0);

  return (
    <TouchableOpacity
      style={styles.loanCard}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityLabel={`Loan ${accountNo}${loan.customer_name ? `, ${loan.customer_name}` : ''}`}
      accessibilityRole="button"
      accessibilityHint="Tap to view loan details"
    >
      <View style={styles.loanHeaderRow}>
        <View style={styles.loanHeaderLeft}>
          <View style={styles.loanNoRow}>
            <Ionicons name="document-text-outline" size={16} color={COLORS.primary} />
            <Text style={styles.loanNo}>{accountNo}</Text>
          </View>
          <View style={styles.loanTypeRow}>
            <FontAwesome5 name="coins" size={13} color={COLORS.textMuted} solid />
            <Text style={styles.loanType}>{productLabel}</Text>
          </View>
        </View>

        {loan.customer_name ? (
          <View style={styles.loanHeaderRight}>
            <View style={styles.customerNameRow}>
              <Ionicons name="person-outline" size={14} color={COLORS.textMuted} />
              <Text style={styles.loanCustomerName} numberOfLines={3}>{loan.customer_name}</Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.loanDivider} />

      <View style={styles.loanGrid}>
        <LoanField icon="wallet-outline"        label="EMI"             value={formatEmiCurrency(loan.emi_amount)} />
        <LoanField icon="time-outline"          label="Tenure"          value={tenureMonths ? `${tenureMonths} months` : '—'} />
        <LoanField icon="calendar-outline"      label="EMI Start Date"  value={fmtDate(loan.emi_start_date)} />
        <LoanField
          icon="layers-outline"
          label="Remaining EMIs"
          value={loan.remaining_emis != null ? String(loan.remaining_emis) : '—'}
        />
      </View>
    </TouchableOpacity>
  );
}

function LoanField({
  icon, label, value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.loanFieldCell}>
      <View style={styles.loanFieldLabelRow}>
        <Ionicons name={icon} size={14} color={COLORS.primary} />
        <Text style={styles.loanFieldLabel}>{label}</Text>
      </View>
      <Text style={styles.loanFieldValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list:          { paddingBottom: 32 },
  centered:      { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  header:        {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow:      { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 12 },
  logoCircle:    {
    width: HEADER_LOGO_SIZE,
    height: HEADER_LOGO_SIZE,
    borderRadius: HEADER_LOGO_SIZE / 2,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  headerLogo:    { width: 30, height: 30 },
  brandName:     { flex: 1, color: COLORS.white, fontSize: 18, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  headerIconBtn: { padding: 4, position: 'relative' },
  notifBadge:    {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.overdue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  notifBadgeText: { color: COLORS.white, fontSize: 9, fontWeight: '800', lineHeight: 11 },

  customerCard:  { backgroundColor: COLORS.white, margin: 16, borderRadius: 12, padding: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6 },
  customerName:  { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  customerDetail:{ fontSize: 13, color: COLORS.textMuted, marginBottom: 3 },

  fallbackBanner:{ backgroundColor: '#fffbeb', borderLeftWidth: 3, borderLeftColor: '#f59e0b', marginHorizontal: 16, marginBottom: 4, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8 },
  fallbackNote:  { fontSize: 12, color: '#92400e', lineHeight: 18 },

  sectionTitle:  { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },

  loanCard:      {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  loanHeaderRow:  { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  loanHeaderLeft: { flex: 1, gap: 6, minWidth: 0 },
  loanHeaderRight:{ maxWidth: '44%', alignItems: 'flex-end', paddingTop: 2 },
  loanNoRow:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  loanNo:         { fontSize: 16, fontWeight: '800', color: COLORS.text, flexShrink: 1 },
  loanTypeRow:    { flexDirection: 'row', alignItems: 'center', gap: 5 },
  loanType:       { fontSize: 12, color: COLORS.textMuted, flexShrink: 1 },
  customerNameRow:{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, justifyContent: 'flex-end' },
  loanCustomerName: { fontSize: 13, fontWeight: '600', color: COLORS.text, textAlign: 'right', flexShrink: 1 },
  loanDivider:    { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.border, marginVertical: 12 },
  loanGrid:       { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
  loanFieldCell:  { width: '50%', marginBottom: 10, paddingRight: 8 },
  loanFieldLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 3 },
  loanFieldLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  loanFieldValue: { fontSize: 14, fontWeight: '700', color: COLORS.text, paddingLeft: 18 },

  emptyBox:      { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
  emptyIcon:     { fontSize: 48, marginBottom: 12 },
  emptyText:     { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyHint:     { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
});
