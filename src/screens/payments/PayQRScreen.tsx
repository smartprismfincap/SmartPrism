/**
 * PayQRScreen — 3-step UPI payment flow
 *
 * Step 1 (amount):   AmountInput + Generate QR
 * Step 2 (qr):       QR code display + "Pay via UPI App" button
 * Step 3 (awaiting): Polling / Refresh Status after UPI app is opened
 *
 * Deep-link callback (spfpay://) is handled GLOBALLY by useDeepLink in App.tsx.
 * That hook submits the callback to the backend and navigates to PaymentResult.
 * This screen only needs "Refresh Status" for users who scanned from another device.
 *
 * Play Store compliance:
 * - QR wrapped in pointerEvents="none" — no long-press save
 * - UPI URI is never copied to clipboard automatically
 */
import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Linking, Alert,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useQuery, useMutation } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';

import { AppStackParamList } from '../../navigation/AppStack';
import { generateQr } from '../../api/paymentApi';
import { getLoanDetail, getReceipts } from '../../api/loanApi';
import { formatCurrency } from '../../utils/formatCurrency';
import { useConfigStore } from '../../stores/configStore';
import AmountInput from '../../components/AmountInput';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'PayQR'>;
type Step  = 'amount' | 'qr' | 'awaiting';

export default function PayQRScreen({ route, navigation }: Props) {
  const { applicationCode, emiCode, suggestedAmount, loanNo } = route.params;
  const { allowPartialPayment, upiMerchantName } = useConfigStore();

  const [step,   setStep]   = useState<Step>('amount');
  const [amount, setAmount] = useState(suggestedAmount ? String(suggestedAmount) : '');
  const [qrData, setQrData] = useState<{ qr_image: string; upi_uri: string; txn_ref: string } | null>(null);
  const qrGeneratedAt = useRef<Date | null>(null);

  // Fetch loan for outstanding balance + suggested EMI amount
  const { data: loanResp } = useQuery({
    queryKey: ['loan', applicationCode],
    queryFn:  () => getLoanDetail(applicationCode).then((r) => r.data.data),
  });
  const loan        = loanResp?.loan ?? {};
  const outstanding = Number(loan.outstanding ?? 0);
  const fullEmi     = Number(loan.emi_amount   ?? 0);

  // When partial payment is disabled, lock amount to suggested (full EMI)
  const lockedAmount   = !allowPartialPayment;
  const effectiveHint  = suggestedAmount
    ? `Suggested: ${formatCurrency(suggestedAmount)} (Full EMI)`
    : fullEmi > 0 ? `Suggested: ${formatCurrency(fullEmi)} (Full EMI)` : undefined;

  // ── Generate QR ──────────────────────────────────────────────────────────
  const { mutate: generate, isPending: isGenerating } = useMutation({
    mutationFn: () => generateQr(applicationCode, parseFloat(amount), emiCode),
    onSuccess: (res) => {
      setQrData(res.data.data);
      qrGeneratedAt.current = new Date();
      setStep('qr');
    },
    onError: (e: any) => Toast.show({
      type: 'error',
      text1: e?.response?.data?.message ?? 'Failed to generate QR code',
    }),
  });

  const amtNum   = parseFloat(amount);
  const canGenerate = !isNaN(amtNum) && amtNum >= 1 && amtNum <= outstanding;

  // ── Open UPI App ─────────────────────────────────────────────────────────
  const openUpiApp = useCallback(async () => {
    if (!qrData?.upi_uri) return;
    const canOpen = await Linking.canOpenURL(qrData.upi_uri).catch(() => false);
    if (canOpen) {
      await Linking.openURL(qrData.upi_uri);
      setStep('awaiting');
    } else {
      Alert.alert(
        'No UPI App Found',
        'Please install GPay, PhonePe, Paytm or any UPI-enabled app to pay.',
      );
    }
  }, [qrData]);

  // ── Refresh Status (manual receipt poll) ─────────────────────────────────
  const { mutate: refreshStatus, isPending: isRefreshing } = useMutation({
    mutationFn: () => getReceipts(applicationCode),
    onSuccess: (res) => {
      const receipts: any[] = res.data?.data?.receipts ?? [];
      const since = qrGeneratedAt.current ?? new Date(0);
      const match = receipts.find(
        (r) =>
          r.txn_ref === qrData?.txn_ref ||
          new Date(r.receipt_date ?? r.created_on) > since,
      );
      if (match) {
        navigation.replace('PaymentResult', {
          outcome:         'SUCCESS',
          txnId:           match.txn_id ?? match.upi_txn_id ?? '',
          amount:          amtNum,
          applicationCode,
          loanNo:          loanNo ?? loan.loan_no ?? applicationCode,
        });
      } else {
        Toast.show({ type: 'info', text1: 'No payment confirmed yet', text2: 'Your UPI app will show the status' });
      }
    },
    onError: () => Toast.show({ type: 'error', text1: 'Could not check payment status' }),
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Outstanding banner */}
      {outstanding > 0 && (
        <View style={styles.outstandingBanner}>
          <Text style={styles.outstandingLabel}>Outstanding Balance</Text>
          <Text style={styles.outstandingValue}>{formatCurrency(outstanding)}</Text>
        </View>
      )}

      {/* ── STEP 1: Amount entry ─────────────────────────────── */}
      {step === 'amount' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Enter Payment Amount</Text>

          <AmountInput
            label="Amount (₹)"
            value={lockedAmount ? (suggestedAmount ? String(suggestedAmount) : String(fullEmi)) : amount}
            onChange={lockedAmount ? () => {} : setAmount}
            maxAmount={outstanding > 0 ? outstanding : undefined}
            disabled={lockedAmount}
            hint={effectiveHint}
          />

          <TouchableOpacity
            style={[styles.primaryBtn, (!canGenerate && !lockedAmount) && styles.primaryBtnDisabled]}
            onPress={() => generate()}
            disabled={isGenerating || (!canGenerate && !lockedAmount)}
            accessibilityLabel="Generate QR code"
            accessibilityRole="button"
          >
            {isGenerating
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.primaryBtnText}>Generate QR Code</Text>
            }
          </TouchableOpacity>
        </View>
      )}

      {/* ── STEP 2: QR display ───────────────────────────────── */}
      {(step === 'qr' || step === 'awaiting') && qrData && (
        <View style={styles.qrSection}>
          {/* NBFC name + Loan No above QR */}
          <Text style={styles.nbfcName}>{upiMerchantName || 'SmartPrism Finance'}</Text>
          <Text style={styles.qrLoanNo}>Loan: {loanNo ?? loan.loan_no ?? applicationCode}</Text>

          {/* QR code — pointerEvents="none" prevents long-press save */}
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.qrWrapper}
          >
            <QRCode
              value={qrData.upi_uri}
              size={240}
              backgroundColor="#ffffff"
              color="#000000"
              logo={undefined}
            />
          </View>

          {/* Amount large */}
          <Text style={styles.qrAmount}>{formatCurrency(amtNum)}</Text>
          <Text style={styles.qrInstruction}>Scan with any UPI app</Text>
          <Text style={styles.qrRef}>Ref: {qrData.txn_ref}</Text>

          {step === 'qr' && (
            <>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={openUpiApp}
                accessibilityLabel="Pay via UPI app"
                accessibilityRole="button"
              >
                <Text style={styles.primaryBtnText}>📱  Pay via UPI App</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => { setQrData(null); setStep('amount'); }}
              >
                <Text style={styles.linkBtnText}>Change amount</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── STEP 3: Awaiting ────────────────────────────── */}
          {step === 'awaiting' && (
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
                  amount: amtNum,
                })}
              >
                <Text style={[styles.linkBtnText, { color: COLORS.textMuted }]}>
                  I'll check later
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen:   { flex: 1, backgroundColor: COLORS.background },
  content:  { padding: 20, gap: 16, paddingBottom: 40 },

  outstandingBanner: {
    backgroundColor: '#fff5f5',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ffd5d5',
  },
  outstandingLabel:  { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  outstandingValue:  { fontSize: 16, fontWeight: '800', color: COLORS.overdue },

  section:      { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },

  qrSection:    { alignItems: 'center', gap: 10 },
  nbfcName:     { fontSize: 16, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  qrLoanNo:     { fontSize: 12, color: COLORS.textMuted },
  qrWrapper:    {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginVertical: 8,
  },
  qrAmount:     { fontSize: 32, fontWeight: '900', color: COLORS.text, letterSpacing: -0.5 },
  qrInstruction:{ fontSize: 13, color: COLORS.textMuted },
  qrRef:        { fontSize: 10, color: COLORS.textMuted },

  primaryBtn:         { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', width: '100%' },
  primaryBtnDisabled: { backgroundColor: '#aaa' },
  primaryBtnText:     { color: '#fff', fontSize: 16, fontWeight: '700' },

  linkBtn:    { padding: 10, alignItems: 'center' },
  linkBtnText:{ color: COLORS.primary, fontSize: 14, fontWeight: '600' },

  awaitingBox:   { width: '100%', gap: 12, alignItems: 'center', marginTop: 8 },
  awaitingText:  { fontSize: 16, fontWeight: '700', color: COLORS.text },
  awaitingHint:  { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', lineHeight: 18 },

  refreshBtn:    {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    width: '100%',
  },
  refreshBtnText:{ color: COLORS.primary, fontSize: 15, fontWeight: '700' },
});
