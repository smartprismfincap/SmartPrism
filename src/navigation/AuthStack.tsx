import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import OTPEntryScreen  from '../screens/auth/OTPEntryScreen';
import OTPVerifyScreen from '../screens/auth/OTPVerifyScreen';
import SetMPINScreen   from '../screens/auth/SetMPINScreen';
import MPINLoginScreen from '../screens/auth/MPINLoginScreen';
import ForgotMPINScreen from '../screens/auth/ForgotMPINScreen';

export type AuthStackParamList = {
  MPINLogin:  { mobile?: string };
  OTPEntry:   undefined;
  OTPVerify:  { mobile: string; devOtp?: string };
  SetMPIN:    { mobile: string; otp_token: string };
  ForgotMPIN: { mobile?: string };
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
      <Stack.Screen name="OTPEntry"   component={OTPEntryScreen}  />
      <Stack.Screen name="OTPVerify"  component={OTPVerifyScreen} />
      <Stack.Screen name="SetMPIN"    component={SetMPINScreen}   />
      <Stack.Screen name="ForgotMPIN" component={ForgotMPINScreen} />
    </Stack.Navigator>
  );
}
