import React, { useRef, useCallback, useEffect } from 'react';
import {
  View, FlatList, StyleSheet, ActivityIndicator, Text,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoanSchedule } from '../../api/loanApi';
import EMIRow from '../../components/EMIRow';
import ScheduleSummaryBar, { EMIItem } from '../../components/ScheduleSummaryBar';
import { COLORS } from '../../constants/colors';

type Props = NativeStackScreenProps<AppStackParamList, 'Schedule'>;

export default function ScheduleScreen({ route, navigation }: Props) {
  const { applicationCode } = route.params;
  const listRef = useRef<FlatList<EMIItem>>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['schedule', applicationCode],
    queryFn:  () => getLoanSchedule(applicationCode).then((r) => r.data.data),
  });

  const schedule: EMIItem[] = data?.schedule ?? [];

  // Index of first non-PAID EMI — auto-scroll target
  const firstActivIdx = schedule.findIndex(
    (e) => (e.status ?? '').toUpperCase() !== 'PAID'
  );

  // Scroll once data is ready
  useEffect(() => {
    if (firstActivIdx >= 0 && schedule.length > 0) {
      // Small delay lets FlatList finish initial render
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
      </View>
    );
  }

  if (schedule.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>No schedule data available.</Text>
      </View>
    );
  }

  return (
    <FlatList
      ref={listRef}
      data={schedule}
      keyExtractor={(item) => String(item.emi_number)}
      ListHeaderComponent={<ScheduleSummaryBar schedule={schedule} />}
      contentContainerStyle={styles.list}
      onScrollToIndexFailed={handleScrollFail}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      renderItem={({ item }) => (
        <EMIRow item={item} onPay={handlePay} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list:    { paddingHorizontal: 12, paddingBottom: 32 },
  centered:{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  empty:   { color: COLORS.textMuted, fontSize: 14 },
});
