import React, { useRef, useCallback, useEffect } from 'react';
import {
  View, FlatList, StyleSheet, ActivityIndicator, Text, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoanSchedule } from '../../api/loanApi';
import EMIRow from '../../components/EMIRow';
import ScheduleSummaryBar, { EMIItem } from '../../components/ScheduleSummaryBar';
import { COLORS } from '../../constants/colors';
import { extractErrorMessage } from '../../utils/errorMessage';
import { logScreen } from '../../utils/logger';

type Props = NativeStackScreenProps<AppStackParamList, 'Schedule'>;

export default function ScheduleScreen({ route, navigation }: Props) {
  const { applicationCode } = route.params;
  const listRef = useRef<FlatList<EMIItem>>(null);

  useEffect(() => { logScreen('ScheduleScreen'); }, []);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['schedule', applicationCode],
    queryFn:  () => getLoanSchedule(applicationCode).then((r) => r.data.data),
    retry:    1,
  });

  const schedule: EMIItem[] = data?.schedule ?? [];

  // Index of first non-PAID EMI — auto-scroll target
  const firstActivIdx = schedule.findIndex(
    (e) => (e.status ?? '').toUpperCase() !== 'PAID'
  );

  // Scroll once data is ready
  useEffect(() => {
    if (firstActivIdx >= 0 && schedule.length > 0) {
      const t = setTimeout(() => {
        listRef.current?.scrollToIndex({
          index:    firstActivIdx,
          animated: true,
          viewOffset: 8,
        });
      }, 300);
      return () => clearTimeout(t);
    }
  }, [firstActivIdx, schedule.length]);

  const handleScrollFail = useCallback(
    ({ highestMeasuredFrameIndex }: { highestMeasuredFrameIndex: number }) => {
      listRef.current?.scrollToIndex({
        index:    Math.min(firstActivIdx, highestMeasuredFrameIndex),
        animated: true,
      });
    },
    [firstActivIdx]
  );

  const handlePay = useCallback(
    (emiCode: string, amount: number) => {
      navigation.push('PayQR', {
        applicationCode,
        emiCode,
        suggestedAmount: amount,
      });
    },
    [navigation, applicationCode]
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading schedule…</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Could not load schedule</Text>
        <Text style={styles.errorMsg}>{extractErrorMessage(error)}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()} accessibilityRole="button">
          <Text style={styles.retryBtnText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (schedule.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyIcon}>📅</Text>
        <Text style={styles.emptyTitle}>No schedule available</Text>
        <Text style={styles.emptyMsg}>Your EMI schedule will appear here once your loan is disbursed.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        ref={listRef}
        data={schedule}
        keyExtractor={(item, index) => String(item.emi_code ?? item.emi_no ?? index)}
        ListHeaderComponent={<ScheduleSummaryBar schedule={schedule} />}
        contentContainerStyle={styles.list}
        onScrollToIndexFailed={handleScrollFail}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          <EMIRow item={item} onPay={handlePay} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea:    { flex: 1, backgroundColor: COLORS.background },
  list:        { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 32 },
  centered:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background, padding: 24, gap: 8 },

  loadingText: { fontSize: 13, color: COLORS.textMuted, marginTop: 8 },

  errorIcon:   { fontSize: 40, marginBottom: 4 },
  errorTitle:  { fontSize: 16, fontWeight: '700', color: COLORS.text },
  errorMsg:    { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
  retryBtn:    { marginTop: 8, backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 28 },
  retryBtnText:{ color: '#fff', fontSize: 15, fontWeight: '700' },

  emptyIcon:   { fontSize: 40, marginBottom: 4 },
  emptyTitle:  { fontSize: 16, fontWeight: '700', color: COLORS.text },
  emptyMsg:    { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
});
