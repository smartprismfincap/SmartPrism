import React from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getReceipts } from '../../api/loanApi';
import { formatCurrency } from '../../utils/formatCurrency';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'Receipts'>;

interface Receipt {
  txn_date?:     string;
  receipt_date?: string;
  amount:        number;
  bank_rrn?:     string;
  txn_id?:       string;
  upi_txn_id?:   string;
  txn_source?:   string;
  source?:       string;
  receipt_no?:   string;
}

function maskTxnId(id: string | undefined): string {
  if (!id || id.length <= 4) return id ?? '—';
  return '*'.repeat(id.length - 4) + id.slice(-4);
}

function fmtDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ReceiptsScreen({ route }: Props) {
  const { applicationCode, loanNo } = route.params;

  const { data, isLoading } = useQuery({
    queryKey: ['receipts', applicationCode],
    queryFn:  () => getReceipts(applicationCode).then((r) => r.data.data),
  });

  const receipts: Receipt[] = data?.receipts ?? [];

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (receipts.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyIcon}>🧾</Text>
        <Text style={styles.emptyTitle}>No Payments Found</Text>
        <Text style={styles.emptyText}>
          Payments appear here after bank confirmation.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={receipts}
      keyExtractor={(_, i) => String(i)}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        loanNo ? (
          <View style={styles.header}>
            <Text style={styles.headerText}>Payment history for {loanNo}</Text>
          </View>
        ) : null
      }
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      renderItem={({ item }) => {
        const txnId = item.bank_rrn ?? item.txn_id ?? item.upi_txn_id;
        const dateStr = item.txn_date ?? item.receipt_date ?? '';
        const source  = item.txn_source ?? item.source;
        return (
          <View style={styles.card}>
            <View style={styles.cardLeft}>
              <Text style={styles.date}>{fmtDate(dateStr)}</Text>
              {source ? <Text style={styles.source}>{source}</Text> : null}
              {item.receipt_no && (
                <Text style={styles.receiptNo}>Receipt: {item.receipt_no}</Text>
              )}
            </View>
            <View style={styles.cardRight}>
              <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
              {txnId && (
                <Text style={styles.txnId} numberOfLines={1}>
                  {maskTxnId(txnId)}
                </Text>
              )}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  centered:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background, padding: 32, gap: 8 },
  emptyIcon:   { fontSize: 48, marginBottom: 8 },
  emptyTitle:  { fontSize: 17, fontWeight: '700', color: COLORS.text },
  emptyText:   { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },

  list:        { padding: 12, paddingBottom: 32 },
  header:      { paddingVertical: 8, paddingHorizontal: 4, marginBottom: 4 },
  headerText:  { fontSize: 13, color: COLORS.textMuted, fontWeight: '500' },

  card:        { backgroundColor: COLORS.white, borderRadius: 10, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', elevation: 1 },
  cardLeft:    { flex: 1, gap: 3 },
  cardRight:   { alignItems: 'flex-end', gap: 4, maxWidth: '45%' },

  date:        { fontSize: 14, fontWeight: '700', color: COLORS.text },
  source:      { fontSize: 11, color: COLORS.textMuted, textTransform: 'capitalize' },
  receiptNo:   { fontSize: 10, color: COLORS.textMuted },

  amount:      { fontSize: 16, fontWeight: '800', color: COLORS.success },
  txnId:       { fontSize: 10, color: COLORS.textMuted, fontFamily: 'monospace' },
});
