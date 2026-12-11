import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoanDetail, getLoanSchedule, getUnmappedPayments } from '../../api/loanApi';
import { computeScheduleStats } from '../../utils/scheduleStats';
import { sendPaymentSmsLink, UPI_OPEN_AMOUNT } from '../../api/paymentApi';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency, formatEmiCurrency } from '../../utils/formatCurrency';
import { loanTypeLabel } from '../../utils/loanTypeLabel';
import { extractErrorMessage } from '../../utils/errorMessage';
import { logScreen, logAction } from '../../utils/logger';
import StatusBadge from '../../components/StatusBadge';
import UnmappedPaymentsPanel from '../../components/UnmappedPaymentsPanel';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'LoanDetail'>;

function fmt(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isValidMobile(mobile: string): boolean {
  const digits = mobile.replace(/\D/g, '').slice(-10);
  return /^[6-9]\d{9}$/.test(digits);
}

export default function LoanDetailScreen({ route, navigation }: Props) {
  const { applicationCode } = route.params;
  const { roleCode, registeredMobile } = useAuthStore();
  const queryClient = useQueryClient();

  useEffect(() => { logScreen('LoanDetailScreen'); }, []);

  const [smsModalVisible, setSmsModalVisible] = useState(false);
  const [smsMobile, setSmsMobile]             = useState(registeredMobile ?? '');
  const [smsError, setSmsError]               = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['loan', applicationCode],
    queryFn:  () => getLoanDetail(applicationCode).then((r) => r.data.data),
    enabled:  Boolean(applicationCode),
  });

  const { data: scheduleData } = useQuery({
    queryKey: ['schedule', applicationCode],
    queryFn:  () => getLoanSchedule(applicationCode).then((r) => r.data.data),
    enabled:  Boolean(applicationCode),
  });

  const {
    data: unmappedData,
    isLoading: unmappedLoading,
    isFetching: unmappedFetching,
    refetch: refetchUnmapped,
  } = useQuery({
    queryKey: ['unmapped', applicationCode],
    queryFn:  () => getUnmappedPayments(applicationCode).then((r) => r.data.data),
    enabled:  Boolean(applicationCode),
  });

  useFocusEffect(
    useCallback(() => {
      if (applicationCode) refetchUnmapped();
    }, [applicationCode, refetchUnmapped]),
  );

  const { mutate: sendSms, isPending: isSendingSms } = useMutation({
    mutationFn: () => sendPaymentSmsLink(
      applicationCode,
      smsMobile.replace(/\D/g, '').slice(-10),
      UPI_OPEN_AMOUNT,
    ),
    onSuccess: (res) => {
      Toast.show({ type: 'success', text1: res.data?.message ?? 'UPI payment link sent.' });
      setSmsModalVisible(false);
      setSmsError('');
      refetchUnmapped();
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.message ?? 'Failed to send SMS';
      setSmsError(msg);
      Toast.show({ type: 'error', text1: msg });
    },
  });

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (isError || !data?.loan) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{extractErrorMessage(error, 'Could not load loan details.')}</Text>
      </View>
    );
  }

  const loan = data.loan;

  // const disbursedAmount = Number(loan.sanction_amount ?? loan.loan_amount ?? 0);
  const tenureMonths    = Number(loan.loan_term ?? loan.tenure ?? 0);
  // const outstanding     = Number(loan.outstanding_balance ?? loan.outstanding ?? 0);
  const overdueAmount   = Number(loan.overdue_amount ?? loan.overdue ?? 0);
  const productLabel    = loan.loan_type_label ?? loan.product_name ?? loanTypeLabel(loan.loan_type);
  const accountNo       = loan.loan_account_no || loan.loan_no || loan.application_code;
  const cachedCustomerName = queryClient
    .getQueryData<{ loans?: { application_code: string; customer_name?: string }[] }>(['loans'])
    ?.loans?.find((l) => l.application_code === applicationCode)?.customer_name;
  const customerName = (loan.customer_name ?? cachedCustomerName ?? '').trim() || '—';

  const scheduleStats = computeScheduleStats(scheduleData?.schedule ?? []);
  const hasScheduleStats = (scheduleData?.schedule?.length ?? 0) > 0;
  const emiStats = hasScheduleStats
    ? scheduleStats
    : {
        total:         Number(loan.total_emis ?? 0),
        paid:          Number(loan.emis_paid ?? 0),
        overdue:       Number(loan.overdue_count ?? 0),
        remaining:     Math.max(0, Number(loan.total_emis ?? 0) - Number(loan.emis_paid ?? 0)),
        overdueAmount,
      };
  const hasOverdue = emiStats.overdue > 0;
  const canPay = roleCode !== 'RESTRICTED_CUSTOMER';

  const openSmsModal = () => {
    logAction('SMS_LINK_MODAL_OPEN', { applicationCode });
    setSmsMobile(registeredMobile ?? '');
    setSmsError('');
    setSmsModalVisible(true);
  };

  const handleSendSms = () => {
    const digits = smsMobile.replace(/\D/g, '').slice(-10);
    if (!isValidMobile(digits)) {
      setSmsError('Enter a valid 10-digit mobile number');
      return;
    }
    setSmsError('');
    sendSms();
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          bounces
          alwaysBounceVertical={false}
          overScrollMode="always"
        >
          <UnmappedPaymentsPanel
            receipts={unmappedData?.receipts ?? []}
            isLoading={unmappedLoading}
            isRefreshing={unmappedFetching && !unmappedLoading}
            onRefresh={() => refetchUnmapped()}
          />

          {canPay && (
            <View style={styles.payActions}>
              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={() => {
                  logAction('PAY_QR_OPEN', { applicationCode });
                  navigation.push('PayQR', {
                    applicationCode,
                    loanNo: accountNo,
                  });
                }}
                accessibilityLabel="Pay EMI by QR code"
                accessibilityRole="button"
              >
                <View style={styles.btnRow}>
                  <Ionicons name="qr-code-outline" size={20} color="#fff" />
                  <Text style={styles.btnPrimaryText}>Pay EMI by QR code</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSms}
                onPress={openSmsModal}
                accessibilityLabel="SMS UPI Payment Link"
                accessibilityRole="button"
              >
                <View style={styles.btnRow}>
                  <Ionicons name="chatbubble-ellipses-outline" size={20} color="#fff" />
                  <Text style={styles.btnSmsText}>SMS UPI Payment Link</Text>
                </View>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.identityRow}>
            <View style={styles.identityLeft}>
              <View style={styles.identityTitleRow}>
                <FontAwesome5 name="coins" size={18} color={COLORS.primary} solid />
                <Text style={styles.productName}>{productLabel}</Text>
              </View>
              <View style={styles.identitySubRow}>
                <Ionicons name="document-text-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.loanNo}>A/C: {accountNo}</Text>
              </View>
            </View>
            <StatusBadge status={loan.status ?? (hasOverdue ? 'OVERDUE' : 'UPCOMING')} />
          </View>

          <View style={styles.card}>
            <InfoRow icon="person-outline"           label="Customer Name"     value={customerName} />
            <InfoRow
              iconNode={<FontAwesome5 name="coins" size={14} color={COLORS.primary} solid />}
              label="Loan Type"
              value={productLabel}
            />
            <InfoRow icon="time-outline"             label="Tenure"            value={tenureMonths ? `${tenureMonths} months` : '—'} />
            <InfoRow icon="wallet-outline"           label="Monthly EMI"       value={formatEmiCurrency(loan.emi_amount)} />
            <InfoRow icon="calendar-outline"         label="EMI Start Date"    value={fmt(loan.emi_start_date)} />
            <InfoRow icon="cash-outline"             label="Disbursement Date" value={fmt(loan.disbursement_date)} />
            <InfoRow
              icon="alert-circle-outline"
              label="Overdue Amount"
              value={formatCurrency(emiStats.overdueAmount)}
              valueColor={emiStats.overdueAmount > 0 ? COLORS.overdue : undefined}
              iconColor={emiStats.overdueAmount > 0 ? COLORS.overdue : COLORS.primary}
              last
            />
            {/* <InfoRow label="Total Paid"        value={formatCurrency(loan.total_paid)} valueColor={COLORS.paid} /> */}
            {/* <InfoRow
              label="Outstanding"
              value={formatCurrency(outstanding)}
              valueColor={hasOverdue ? COLORS.overdue : COLORS.primary}
              last
            /> */}
          </View>

          <View style={styles.statsRow}>
            <StatBox icon="layers-outline"         label="Total EMIs" value={String(emiStats.total)} />
            <StatBox icon="checkmark-circle-outline" label="Paid"     value={String(emiStats.paid)} color={COLORS.paid} />
            <StatBox
              icon="warning-outline"
              label="Overdue"
              value={String(emiStats.overdue)}
              color={emiStats.overdue > 0 ? COLORS.overdue : COLORS.text}
            />
            <StatBox icon="hourglass-outline"     label="Remaining" value={String(emiStats.remaining)} color={COLORS.primary} />
          </View>

          <TouchableOpacity
            style={styles.btnSecondary}
            onPress={() => navigation.push('Schedule', { applicationCode })}
            accessibilityLabel="View EMI Schedule"
            accessibilityRole="button"
          >
            <View style={styles.btnRow}>
              <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
              <Text style={styles.btnSecondaryText}>View EMI Schedule</Text>
            </View>
          </TouchableOpacity>

          {/* <TouchableOpacity
            style={styles.historyLink}
            onPress={() => navigation.push('Receipts', {
              applicationCode,
              loanNo: accountNo,
            })}
            accessibilityLabel="View payment history"
            accessibilityRole="button"
          >
            <Text style={styles.historyLinkText}>🧾  Payment History</Text>
          </TouchableOpacity> */}
        </ScrollView>
      </SafeAreaView>

      {/* SMS payment link modal — independent of PayQRScreen */}
      <Modal
        visible={smsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSmsModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Send UPI Payment Link</Text>
            <Text style={styles.helperText}>
              The recipient will enter the payment amount in their UPI app.
            </Text>
            <Text style={styles.fieldLabel}>Mobile Number</Text>
            <TextInput
              style={styles.textInput}
              placeholder="10-digit mobile"
              value={smsMobile}
              onChangeText={(t) => { setSmsMobile(t); setSmsError(''); }}
              keyboardType="phone-pad"
              maxLength={12}
              accessibilityLabel="Mobile number for SMS payment link"
            />
            <Text style={styles.helperText}>
              An SMS with the UPI payment link will be sent to this number.
            </Text>
            {smsError ? <Text style={styles.fieldError}>{smsError}</Text> : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setSmsModalVisible(false)}
                accessibilityRole="button"
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnSubmit, isSendingSms && styles.modalBtnDisabled]}
                onPress={handleSendSms}
                disabled={isSendingSms}
                accessibilityRole="button"
              >
                {isSendingSms
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.modalBtnSubmitText}>Send SMS</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function InfoRow({
  icon, iconNode, label, value, valueColor, iconColor, last,
}: {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  iconNode?: React.ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  iconColor?: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={styles.rowLabelWrap}>
        {iconNode ?? <Ionicons name={icon!} size={16} color={iconColor ?? COLORS.primary} />}
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

function StatBox({
  icon, label, value, color,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <View style={styles.statBox}>
      <Ionicons name={icon} size={18} color={color ?? COLORS.textMuted} style={styles.statIcon} />
      <Text style={[styles.statValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea:    { flex: 1, backgroundColor: COLORS.background },
  scroll:      { flex: 1 },
  content:     { padding: 16, gap: 14, paddingBottom: 40 },
  centered:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  payActions:  { gap: 10, marginBottom: 4 },
  btnRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  identityRow:     { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingBottom: 4 },
  identityLeft:    { flex: 1, gap: 6, paddingRight: 12 },
  identityTitleRow:{ flexDirection: 'row', alignItems: 'center', gap: 8 },
  identitySubRow:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  productName:     { fontSize: 18, fontWeight: '800', color: COLORS.text, flexShrink: 1 },
  loanNo:          { fontSize: 12, color: COLORS.textMuted, flexShrink: 1 },

  card:            { backgroundColor: COLORS.white, borderRadius: 14, elevation: 2, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, overflow: 'hidden' },
  row:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, minHeight: 44 },
  rowBorder:       { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  rowLabelWrap:    { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, paddingRight: 8 },
  rowLabel:        { fontSize: 13, color: COLORS.textMuted, fontWeight: '600' },
  rowValue:        { fontSize: 13, fontWeight: '700', color: COLORS.text, maxWidth: '48%', textAlign: 'right' },

  statsRow:        { flexDirection: 'row', gap: 8 },
  statBox:         { flex: 1, backgroundColor: COLORS.white, borderRadius: 10, padding: 12, alignItems: 'center', elevation: 1 },
  statIcon:        { marginBottom: 4 },
  statValue:       { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statLabel:       { fontSize: 10, color: COLORS.textMuted, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.4, textAlign: 'center' },

  errorIcon:        { fontSize: 36, marginBottom: 8 },
  errorText:        { color: COLORS.overdue, fontSize: 14, textAlign: 'center', paddingHorizontal: 24 },

  historyLink:      { alignItems: 'center', paddingVertical: 10 },
  historyLinkText:  { color: COLORS.primary, fontSize: 14, fontWeight: '600' },

  btnSecondary:     { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center' },
  btnSecondaryText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
  btnPrimary:       { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center' },
  btnPrimaryText:   { color: '#fff', fontSize: 15, fontWeight: '700' },
  btnSms:           { backgroundColor: '#1abc9c', borderRadius: 10, padding: 15, alignItems: 'center' },
  btnSmsText:       { color: '#fff', fontSize: 15, fontWeight: '700' },

  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalBox:         { backgroundColor: COLORS.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 24, gap: 8 },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  fieldLabel:       { fontSize: 13, fontWeight: '600', color: COLORS.text },
  textInput:        { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14, fontSize: 16, color: COLORS.text, backgroundColor: COLORS.white },
  helperText:       { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  fieldError:       { fontSize: 12, color: COLORS.danger },
  modalActions:     { flexDirection: 'row', gap: 12, marginTop: 16 },
  modalBtnCancel:   { flex: 1, borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, padding: 14, alignItems: 'center' },
  modalBtnCancelText:{ color: COLORS.text, fontSize: 15, fontWeight: '600' },
  modalBtnSubmit:   { flex: 1, backgroundColor: '#1abc9c', borderRadius: 10, padding: 14, alignItems: 'center' },
  modalBtnSubmitText:{ color: '#fff', fontSize: 15, fontWeight: '700' },
  modalBtnDisabled: { opacity: 0.6 },
});
