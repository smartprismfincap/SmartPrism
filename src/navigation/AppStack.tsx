import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen      from '../screens/home/DashboardScreen';
import SettingsScreen       from '../screens/home/SettingsScreen';
import NotificationsScreen  from '../screens/home/NotificationsScreen';
import LoanDetailScreen     from '../screens/loans/LoanDetailScreen';
import ScheduleScreen       from '../screens/loans/ScheduleScreen';
import PayQRScreen          from '../screens/payments/PayQRScreen';
import PaymentResultScreen  from '../screens/payments/PaymentResultScreen';
import ReceiptsScreen       from '../screens/payments/ReceiptsScreen';
import HtmlContentScreen, { HtmlContentParams } from '../screens/legal/HtmlContentScreen';
import { COLORS } from '../constants/colors';

export type AppStackParamList = {
  Dashboard:     undefined;
  Notifications: undefined;
  Settings:      undefined;
  LegalContent:  HtmlContentParams;
  LoanDetail:    { applicationCode: string };
  Schedule:      { applicationCode: string };
  Receipts:      { applicationCode: string; loanNo?: string };
  PayQR:         { applicationCode: string; emiCode?: string; suggestedAmount?: number; loanNo?: string };
  PaymentResult: {
    outcome:         'SUCCESS' | 'FAILED' | 'PENDING';
    txnId?:          string;
    amount?:         number;
    applicationCode?: string;
    loanNo?:         string;
    responseCode?:   string;
    timestamp?:      string;
  };
};

const Stack = createNativeStackNavigator<AppStackParamList>();

const HEADER = {
  headerStyle:      { backgroundColor: COLORS.primary },
  headerTintColor:  COLORS.white,
  headerTitleStyle: { fontWeight: '600' as const },
};

export default function AppStack() {
  return (
    <Stack.Navigator screenOptions={HEADER} initialRouteName="Dashboard">
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Notifications"  component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name="Settings"       component={SettingsScreen}      options={{ title: 'Account & Support' }} />
      <Stack.Screen name="LegalContent"   component={HtmlContentScreen}   options={{ title: 'Legal' }} />
      <Stack.Screen name="LoanDetail"     component={LoanDetailScreen}    options={{ title: 'Loan Details' }} />
      <Stack.Screen name="Schedule"       component={ScheduleScreen}      options={{ title: 'EMI Schedule' }} />
      <Stack.Screen name="Receipts"       component={ReceiptsScreen}      options={{ title: 'Payment History' }} />
      <Stack.Screen name="PayQR"          component={PayQRScreen}         options={{ title: 'Pay via UPI' }} />
      <Stack.Screen
        name="PaymentResult"
        component={PaymentResultScreen}
        options={{ title: 'Payment', headerBackVisible: false }}
      />
    </Stack.Navigator>
  );
}
