/**
 * PayQRScreen — UPI QR payment (open amount; user enters amount in UPI app).
 */
import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Linking, Alert, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { useQuery, useMutation } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';

import { AppStackParamList } from '../../navigation/AppStack';
import { generateQr, QrPaymentData, UPI_OPEN_AMOUNT } from '../../api/paymentApi';
import { getLoanDetail, getReceipts } from '../../api/loanApi';
import { formatCurrency } from '../../utils/formatCurrency';
import { useConfigStore } from '../../stores/configStore';
import { COLORS } from '../../constants/colors';
import { LOGO } from '../../constants/branding';
import { logScreen, logAction, logError } from '../../utils/logger';

type Props = NativeStackScreenProps<AppStackParamList, 'PayQR'>;

export default function PayQRScreen({ route, navigation }: Props) {
  const { applicationCode, emiCode, loanNo } = route.params;
  const { upiMerchantName } = useConfigStore();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();

  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const qrGeneratedAt = useRef<Date | null>(null);

  useEffect(() => { logScreen('PayQRScreen'); }, []);

  const layout = useMemo(() => {
    const compact = screenH < 700;
    const qrSize  = Math.min(screenW - 96, screenH * (compact ? 0.28 : 0.32), 240);
    return {
      compact,
      qrSize:     Math.max(160, Math.round(qrSize)),
      logoSize:   Math.min(72, Math.round(screenW * 0.17)),
      qrLogoSize: Math.max(32, Math.round(qrSize * 0.18)),
      hPad:       Math.max(16, Math.round(screenW * 0.05)),
      footerPad:  Math.max(insets.bottom, 12) + 8,
    };
  }, [screenW, screenH, insets.bottom]);

  const { data: loanResp } = useQuery({
    queryKey: ['loan', applicationCode],
    queryFn:  () => getLoanDetail(applicationCode).then((r) => r.data.data),
  });
  const loan          = loanResp?.loan ?? {};
  const overdueAmount = Number(loan.overdue_amount ?? loan.overdue ?? 0);

  const {
    data: qrData,
    isLoading: qrLoading,
    isFetching: qrFetching,
    isError: qrError,
    error: qrErrorObj,
    refetch: refetchQr,
  } = useQuery({
    queryKey: ['qr', applicationCode, emiCode, UPI_OPEN_AMOUNT],
    queryFn: async () => {
      logAction('QR_GENERATE', { applicationCode, amount: UPI_OPEN_AMOUNT });
      const res = await generateQr(applicationCode, UPI_OPEN_AMOUNT, emiCode);
      qrGeneratedAt.current = new Date();
      return res.data.data as QrPaymentData;
    },
    enabled: Boolean(applicationCode),
    retry:   1,
  });

  const openUpiApp = useCallback(async () => {
    if (!qrData?.upi_uri) return;
    const canOpen = await Linking.canOpenURL(qrData.upi_uri).catch(() => false);
    if (canOpen) {
      logAction('UPI_APP_OPEN', { applicationCode });
      await Linking.openURL(qrData.upi_uri);
      setAwaitingPayment(true);
    } else {
      Alert.alert(
        'No UPI App Found',
        'Please install GPay, PhonePe, Paytm or any UPI-enabled app to pay.',
      );
    }
  }, [qrData, applicationCode]);

  const { mutate: refreshStatus, isPending: isRefreshing } = useMutation({
    mutationFn: () => getReceipts(applicationCode),
    onSuccess: (res) => {
      const receipts: any[] = res.data?.data?.receipts ?? [];
      const since = qrGeneratedAt.current ?? new Date(0);
      const match = receipts.find((r) => {
        const receiptDate = r.txn_date ?? r.receipt_date ?? r.created_on;
        return new Date(receiptDate) > since;
      });
      if (match) {
        navigation.replace('PaymentResult', {
          outcome:         'SUCCESS',
          txnId:           match.bank_rrn ?? match.txn_id ?? match.upi_txn_id ?? '',
          amount:          Number(match.amount ?? match.Amount ?? 0),
          applicationCode,
          loanNo:          loanNo ?? loan.loan_no ?? applicationCode,
        });
      } else {
        Toast.show({
          type: 'info',
          text1: 'Payment not received yet',
          text2: 'Check Unmapped Payments on Loan Details for RRN.',
        });
      }
    },
    onError: (e: any) => {
      logError(e, 'PayQRScreen.refreshStatus');
      Toast.show({ type: 'error', text1: 'Could not check payment status. Please try again.' });
    },
  });

  const displayCompany = qrData?.company_name || upiMerchantName || 'Smart Prism Fincap Pvt Ltd';
  const displayLoanNo  = qrData?.loan_no || loanNo || loan.loan_no || applicationCode;
  const isLoading      = qrLoading || qrFetching;
  const qrErrorMessage = (qrErrorObj as any)?.response?.data?.message ?? 'Failed to generate QR code';

  const footerStyle = [
    styles.footer,
    { paddingHorizontal: layout.hPad, paddingBottom: layout.footerPad },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: layout.hPad, paddingBottom: 16 },
        ]}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
      >
        {overdueAmount > 0 && (
          <View style={styles.overdueBanner}>
            <Text style={styles.overdueLabel}>Overdue Amount</Text>
            <Text style={styles.overdueValue}>{formatCurrency(overdueAmount)}</Text>
          </View>
        )}

        <Text style={styles.amountHint}>
          Enter the payment amount in your UPI app when you scan the QR code or open the payment link.
        </Text>

        {isLoading && (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Generating QR code…</Text>
          </View>
        )}

        {!isLoading && qrError && (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{qrErrorMessage}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => refetchQr()}>
              <Text style={styles.retryBtnText}>Try again</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isLoading && qrData && (
          <View style={[styles.qrSection, layout.compact && styles.qrSectionCompact]}>
            <Image
              source={LOGO}
              style={[styles.qrLogo, { width: layout.logoSize, height: layout.logoSize }]}
              resizeMode="contain"
              accessibilityLabel="Company logo"
            />
            <Text style={styles.companyName}>{displayCompany}</Text>
            {qrData.borrower_name ? (
              <Text style={styles.qrBorrower}>Name: {qrData.borrower_name}</Text>
            ) : null}
            <Text style={styles.qrLoanNo}>Loan No.: {displayLoanNo}</Text>
            <Text style={styles.qrHint}>Scan the QR code to pay via UPI</Text>

            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.qrWrapper, layout.compact && styles.qrWrapperCompact]}
            >
              <QRCode
                value={qrData.upi_uri}
                size={layout.qrSize}
                backgroundColor="#ffffff"
                color="#000000"
                logo={LOGO}
                logoSize={layout.qrLogoSize}
                logoBackgroundColor="#fff"
                logoMargin={2}
                logoBorderRadius={4}
                ecl="L"
              />
            </View>

            {qrData.vpa ? <Text style={styles.qrVpa}>{qrData.vpa}</Text> : null}
            {qrData.txn_ref ? <Text style={styles.qrRef}>Ref: {qrData.txn_ref}</Text> : null}
          </View>
        )}
      </ScrollView>

      {!isLoading && qrData && !awaitingPayment && (
        <View style={footerStyle}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={openUpiApp}
            accessibilityLabel="Pay via UPI app"
            accessibilityRole="button"
          >
            <Text style={styles.primaryBtnText}>📱  Pay via UPI App</Text>
          </TouchableOpacity>
        </View>
      )}

      {!isLoading && qrData && awaitingPayment && (
        <View style={footerStyle}>
          <View style={styles.awaitingBox}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.awaitingText}>Awaiting payment confirmation…</Text>
            <Text style={styles.awaitingHint}>
              Once your UPI app confirms, this screen will update.{'\n'}
              If you paid from another device, tap Refresh below.
            </Text>

            <TouchableOpacity
              style={styles.refreshBtn}
              onPress={() => refreshStatus()}
              disabled={isRefreshing}
              accessibilityLabel="Refresh payment status"
              accessibilityRole="button"
            >
              {isRefreshing
                ? <ActivityIndicator color={COLORS.primary} />
                : <Text style={styles.refreshBtnText}>🔄  Refresh Status</Text>
              }
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkBtn} onPress={openUpiApp}>
              <Text style={styles.linkBtnText}>Open UPI App again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => navigation.replace('PaymentResult', {
                outcome: 'PENDING',
                applicationCode,
                loanNo: loanNo ?? loan.loan_no ?? applicationCode,
              })}
            >
              <Text style={[styles.linkBtnText, { color: COLORS.textMuted }]}>
                I'll check later
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: COLORS.background },
  scroll:  { flex: 1 },
  content: { paddingTop: 16, gap: 14, flexGrow: 1 },

  overdueBanner: {
    backgroundColor: '#fff5f5',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ffd5d5',
  },
  overdueLabel: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  overdueValue: { fontSize: 16, fontWeight: '800', color: COLORS.overdue },

  amountHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
  },

  centered:    { alignItems: 'center', paddingVertical: 32, gap: 12 },
  loadingText: { fontSize: 14, color: COLORS.textMuted },
  errorText:   { color: COLORS.overdue, fontSize: 14, textAlign: 'center', paddingHorizontal: 24 },

  retryBtn:     { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  retryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  qrSection:        { alignItems: 'center', gap: 6 },
  qrSectionCompact: { gap: 4 },
  qrLogo:           { marginBottom: 4 },
  companyName:      { fontSize: 16, fontWeight: '400', color: '#2c3e50', textAlign: 'center', marginBottom: 4 },
  qrBorrower:       { fontSize: 15, fontWeight: '700', color: '#2c3e50', textAlign: 'center' },
  qrLoanNo:         { fontSize: 12, color: '#555', textAlign: 'center' },
  qrHint:           { fontSize: 11, color: '#aaa', textAlign: 'center', marginBottom: 8 },
  qrWrapper: {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginVertical: 8,
  },
  qrWrapperCompact: { padding: 12, marginVertical: 4 },
  qrVpa:              { fontSize: 12, color: '#888', textAlign: 'center' },
  qrRef:              { fontSize: 10, color: COLORS.textMuted, textAlign: 'center' },

  footer: {
    backgroundColor: COLORS.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  primaryBtn:     { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', width: '100%' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  linkBtn:     { padding: 8, alignItems: 'center' },
  linkBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },

  awaitingBox:  { width: '100%', gap: 10, alignItems: 'center' },
  awaitingText: { fontSize: 15, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  awaitingHint: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', lineHeight: 18 },

  refreshBtn: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    width: '100%',
  },
  refreshBtnText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
});
