import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import OTPEntryScreen  from '../screens/auth/OTPEntryScreen';
import OTPVerifyScreen from '../screens/auth/OTPVerifyScreen';
import SetMPINScreen   from '../screens/auth/SetMPINScreen';
import MPINLoginScreen from '../screens/auth/MPINLoginScreen';
import ForgotMPINScreen from '../screens/auth/ForgotMPINScreen';

export type AuthStackParamList = {
  OTPEntry:   undefined;
  OTPVerify:  { mobile: string };
  SetMPIN:    { mobile: string; otp_token: string; dob: string };
  MPINLogin:  { mobile: string };
  ForgotMPIN: { mobile?: string };
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="OTPEntry"
    >
      <Stack.Screen name="OTPEntry"   component={OTPEntryScreen}  />
      <Stack.Screen name="OTPVerify"  component={OTPVerifyScreen} />
      <Stack.Screen name="SetMPIN"    component={SetMPINScreen}   />
      <Stack.Screen name="MPINLogin"  component={MPINLoginScreen} />
      <Stack.Screen name="ForgotMPIN" component={ForgotMPINScreen} />
    </Stack.Navigator>
  );
}
