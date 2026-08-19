import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { formatCurrency } from '../../utils/formatCurrency';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'PaymentResult'>;

const CONFIG = {
  SUCCESS: {
    icon:       '✅',
    iconColor:  COLORS.success,
    title:      'Payment Submitted Successfully',
    subtitle:   'Your EMI schedule will be updated within 1 working day.',
  },
  FAILED: {
    icon:       '❌',
    iconColor:  COLORS.overdue,
    title:      'Payment Failed',
    subtitle:   'Please check your UPI app or bank account for details.',
  },
  PENDING: {
    icon:       '⏳',
    iconColor:  '#f59e0b',
    title:      'Awaiting Confirmation',
    subtitle:   'If you have paid, your EMI schedule will reflect within 1 working day.',
  },
} as const;

export default function PaymentResultScreen({ route, navigation }: Props) {
  const { outcome, txnId, amount, applicationCode, loanNo, responseCode, timestamp } = route.params;

  const cfg = CONFIG[outcome] ?? CONFIG.PENDING;

  return (
    <ScrollView contentContainerStyle={styles.container}>

      {/* ── Icon ── */}
      <Text style={[styles.icon, { color: cfg.iconColor }]}>{cfg.icon}</Text>

      {/* ── Title / subtitle ── */}
      <Text style={[styles.title, { color: cfg.iconColor }]}>{cfg.title}</Text>
      <Text style={styles.subtitle}>{cfg.subtitle}</Text>

      {/* ── Detail card ── */}
      {(loanNo || applicationCode || amount || txnId || timestamp) && (
        <View style={styles.card}>
          {(loanNo ?? applicationCode) ? (
            <DetailRow label="Loan Account" value={loanNo ?? applicationCode ?? ''} />
          ) : null}
          {amount && amount > 0 ? (
            <DetailRow
              label="Amount"
              value={formatCurrency(amount)}
              valueColor={outcome === 'SUCCESS' ? COLORS.success : undefined}
            />
          ) : null}
          {txnId ? (
            <DetailRow label="UPI Transaction ID" value={txnId} mono />
          ) : null}
          {timestamp ? (
            <DetailRow label="Time" value={timestamp} last />
          ) : null}
        </View>
      )}

      {/* ── Debug: response code (dev builds only) ── */}
      {__DEV__ && responseCode && (
        <Text style={styles.debug}>responseCode: {responseCode}</Text>
      )}

      {/* ── Action buttons ── */}
      {outcome === 'FAILED' ? (
        <>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Try Again"
            accessibilityRole="button"
          >
            <Text style={styles.primaryBtnText}>Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.popToTop()}
            accessibilityLabel="Back to Dashboard"
            accessibilityRole="button"
          >
            <Text style={styles.secondaryBtnText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.popToTop()}
          accessibilityLabel="Back to Dashboard"
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

function DetailRow({
  label, value, valueColor, mono, last,
}: {
  label: string; value: string; valueColor?: string; mono?: boolean; last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.detailBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text
        style={[
          styles.detailValue,
          mono       && styles.detailMono,
          valueColor && { color: valueColor },
        ]}
        numberOfLines={2}
        selectable
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:     { flexGrow: 1, backgroundColor: COLORS.background, alignItems: 'center', padding: 28, paddingTop: 48, gap: 16 },

  icon:          { fontSize: 72, marginBottom: 8 },
  title:         { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  subtitle:      { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20, maxWidth: 300 },

  card:          { width: '100%', backgroundColor: COLORS.white, borderRadius: 14, overflow: 'hidden', elevation: 2, marginVertical: 8 },
  detailRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  detailBorder:  { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  detailLabel:   { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  detailValue:   { fontSize: 13, fontWeight: '700', color: COLORS.text, flex: 2, textAlign: 'right' },
  detailMono:    { fontFamily: 'monospace', fontSize: 11 },

  debug:         { fontSize: 11, color: COLORS.textMuted, backgroundColor: '#f5f5f5', padding: 6, borderRadius: 4, fontFamily: 'monospace' },

  primaryBtn:    { backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center', width: '100%' },
  primaryBtnText:{ color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryBtn:  { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 10, padding: 13, alignItems: 'center', width: '100%' },
  secondaryBtnText:{ color: COLORS.primary, fontSize: 16, fontWeight: '600' },
});
