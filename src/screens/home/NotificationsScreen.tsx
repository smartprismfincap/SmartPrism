import React, { useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/AppStack';
import { getLoans } from '../../api/loanApi';
import { useAuthStore } from '../../stores/authStore';
import { buildLoanNotifications, AppNotification } from '../../utils/loanNotifications';
import { COLORS } from '../../constants/colors';
import { logScreen, logAction } from '../../utils/logger';

type Props = NativeStackScreenProps<AppStackParamList, 'Notifications'>;

export default function NotificationsScreen({ navigation }: Props) {
  const { verifyLoans } = useAuthStore();

  useEffect(() => { logScreen('NotificationsScreen'); }, []);

  const { data, isLoading } = useQuery({
    queryKey: ['loans'],
    queryFn:  () => getLoans().then((r) => r.data.data),
    retry:    1,
  });

  const loans = data?.loans?.length ? data.loans : verifyLoans;

  const notifications = useMemo(
    () => buildLoanNotifications(loans),
    [loans],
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
      style={styles.list}
      contentContainerStyle={notifications.length === 0 ? styles.emptyContainer : styles.content}
      data={notifications}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <Ionicons name="notifications-off-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No notifications</Text>
          <Text style={styles.emptyHint}>
            EMI reminders and payment alerts will appear here.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <NotificationRow
          item={item}
          onPress={() => {
            logAction('NOTIFICATION_OPEN', { applicationCode: item.applicationCode, kind: item.kind });
            navigation.navigate('LoanDetail', { applicationCode: item.applicationCode });
          }}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

function NotificationRow({
  item, onPress,
}: {
  item: AppNotification;
  onPress: () => void;
}) {
  const isOverdue = item.kind === 'overdue';
  const iconName  = isOverdue ? 'alert-circle' : 'calendar';
  const iconColor = isOverdue ? COLORS.overdue : COLORS.primary;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${item.message}`}
    >
      <View style={[styles.iconWrap, { backgroundColor: isOverdue ? '#fff5f5' : '#eff6ff' }]}>
        <Ionicons name={iconName} size={22} color={iconColor} />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.rowMessage}>{item.message}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  list:           { flex: 1, backgroundColor: COLORS.background },
  content:        { padding: 16, paddingBottom: 32 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', padding: 32 },
  centered:       { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  row:       {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    gap: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  iconWrap:  { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowBody:   { flex: 1, gap: 3 },
  rowTitle:  { fontSize: 14, fontWeight: '700', color: COLORS.text },
  rowMessage:{ fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  separator: { height: 10 },

  emptyBox:  { alignItems: 'center', gap: 8 },
  emptyTitle:{ fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 8 },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
});
