import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { CustomerInfo, VerifyLoan } from '../stores/authStore';
import OTPEntryScreen   from '../screens/auth/OTPEntryScreen';
import OTPVerifyScreen  from '../screens/auth/OTPVerifyScreen';
import SetMPINScreen    from '../screens/auth/SetMPINScreen';
import MPINLoginScreen  from '../screens/auth/MPINLoginScreen';
import ForgotMPINScreen from '../screens/auth/ForgotMPINScreen';
import BiometricScreen  from '../screens/auth/BiometricScreen';
import HtmlContentScreen, { HtmlContentParams } from '../screens/legal/HtmlContentScreen';
import { COLORS } from '../constants/colors';

export type AuthStackParamList = {
  MPINLogin:  { mobile?: string };
  Biometric:  { mobile: string };
  OTPEntry:   { mobile?: string };
  OTPVerify:  {
    mobile: string;
    devOtp?: string;
    nextStep?: 'set_mpin' | 'mpin_login';
    registrationIntent?: boolean;
  };
  SetMPIN:    {
    mobile: string;
    otp_token: string;
    applicationCode?: string;
    customer?: CustomerInfo;
    loans?: VerifyLoan[];
  };
  ForgotMPIN: { mobile?: string };
  LegalContent: HtmlContentParams;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

type Props = {
  registeredMobile?: string | null;
};

export default function AuthStack({ registeredMobile }: Props) {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="MPINLogin"
    >
      <Stack.Screen
        name="MPINLogin"
        component={MPINLoginScreen}
        initialParams={{ mobile: registeredMobile ?? undefined }}
      />
      <Stack.Screen name="Biometric"  component={BiometricScreen} />
      <Stack.Screen name="OTPEntry"   component={OTPEntryScreen}  />
      <Stack.Screen name="OTPVerify"  component={OTPVerifyScreen} />
      <Stack.Screen name="SetMPIN"    component={SetMPINScreen}   />
      <Stack.Screen name="ForgotMPIN" component={ForgotMPINScreen} />
      <Stack.Screen
        name="LegalContent"
        component={HtmlContentScreen}
        options={{
          headerShown: true,
          title: 'Legal',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: '600' },
        }}
      />
    </Stack.Navigator>
  );
}
