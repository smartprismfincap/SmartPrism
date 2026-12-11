import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator,
  UIManager, Platform, LayoutAnimation,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UnmappedPayment } from '../api/loanApi';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  receipts:     UnmappedPayment[];
  isLoading:    boolean;
  isRefreshing: boolean;
  onRefresh:    () => void;
}

function fmtDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isToday(dateStr: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getDate() === now.getDate()
    && d.getMonth() === now.getMonth()
    && d.getFullYear() === now.getFullYear();
}

export default function UnmappedPaymentsPanel({
  receipts, isLoading, isRefreshing, onRefresh,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const showSpinner = isLoading || isRefreshing;

  const toggle = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  }, []);

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerToggle}
          onPress={toggle}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Unmapped payments, ${receipts.length} items`}
          accessibilityHint={expanded ? 'Tap to collapse' : 'Tap to expand'}
          accessibilityState={{ expanded }}
        >
          <Ionicons name="alert-circle-outline" size={18} color="#e67e22" />
          <Text style={styles.title}>Unmapped Payments</Text>
          {!isLoading && (
            <View style={[
              styles.badge,
              { backgroundColor: receipts.length > 0 ? '#e67e22' : '#bdc3c7' },
            ]}>
              <Text style={styles.badgeText}>{receipts.length}</Text>
            </View>
          )}
          <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onRefresh}
          disabled={showSpinner}
          style={styles.refreshBtn}
          accessibilityLabel="Refresh unmapped payments"
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          {showSpinner
            ? <ActivityIndicator size="small" color="#e67e22" />
            : <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />
          }
        </TouchableOpacity>
      </View>

      {expanded && (
        <View style={styles.body}>
          <Text style={styles.hint}>
            Successful UPI payments appear here with RRN until mapped to your EMI.
          </Text>

          {isLoading ? (
            <ActivityIndicator size="small" color="#e67e22" style={styles.loader} />
          ) : receipts.length > 0 ? (
            receipts.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.card,
                  isToday(item.txn_date) && styles.cardToday,
                  item.is_cancelled && styles.cardCancelled,
                ]}
              >
                <View style={styles.cardRow}>
                  <Text style={styles.cardDate}>{fmtDate(item.txn_date)}</Text>
                  <Text style={styles.cardAmount}>{formatCurrency(item.amount)}</Text>
                  <View style={styles.kindBadge}>
                    <Text style={styles.kindText}>UPI</Text>
                  </View>
                </View>
                {item.customer_name ? (
                  <Text style={styles.cardName}>{item.customer_name}</Text>
                ) : null}
                {item.ref_number ? (
                  <Text style={styles.cardRef}>Ref: {item.ref_number}</Text>
                ) : null}
                {item.payer_va ? (
                  <Text style={styles.cardSub}>UPI ID: {item.payer_va}</Text>
                ) : null}
                {item.txn_source ? (
                  <Text style={styles.cardSource}>{item.txn_source}</Text>
                ) : null}
                {item.is_cancelled && (
                  <Text style={styles.cancelledLabel}>Cancelled</Text>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyMsg}>No unmapped payments found.</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#fdebd0',
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 10,
  },
  headerToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 8,
  },
  title:      { fontSize: 15, fontWeight: '700', color: COLORS.text, flex: 1 },
  badge:      { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, minWidth: 24, alignItems: 'center' },
  badgeText:  { fontSize: 11, fontWeight: '800', color: '#fff' },
  chevron:    { fontSize: 10, color: COLORS.textMuted, width: 12, textAlign: 'center' },
  refreshBtn: { padding: 4 },

  body:     { borderTopWidth: 1, borderTopColor: '#fdebd0', padding: 14, gap: 8 },
  hint:     { fontSize: 11, color: COLORS.textMuted, lineHeight: 16 },
  loader:   { marginVertical: 12 },
  emptyMsg: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', paddingVertical: 10 },

  card: {
    backgroundColor: '#fafafa',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  cardToday:     { borderColor: '#e67e22', backgroundColor: '#fffaf5' },
  cardCancelled: { opacity: 0.6 },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardDate:   { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  cardAmount: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  kindBadge:  { backgroundColor: '#2980b9', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  kindText:   { fontSize: 10, fontWeight: '700', color: '#fff' },
  cardName:   { fontSize: 13, fontWeight: '600', color: COLORS.text },
  cardRef:    { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  cardSub:    { fontSize: 11, color: COLORS.textMuted },
  cardSource: { fontSize: 10, color: '#aaa' },
  cancelledLabel: { fontSize: 11, fontWeight: '700', color: COLORS.overdue },
});
