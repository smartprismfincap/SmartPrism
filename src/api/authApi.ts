import api from './client';

export const sendOtp = (mobile: string) =>
  api.post('/auth/otp/send', { mobile_no: mobile });

export const verifyOtp = (mobile: string, otp: string) =>
  api.post('/auth/otp/verify', { mobile_no: mobile, otp }, { timeout: 20000 });

/** Registration / account-restore flow — returns Set MPIN token for inactive accounts. */
export const verifyOtpForSetup = (mobile: string, otp: string) =>
  api.post('/auth/otp/verify', { mobile_no: mobile, otp, flow: 'setup' }, { timeout: 20000 });

export const register = (payload: {
  otp_token: string;
  mpin: string;
  mpin_confirm: string;
}) => api.post('/auth/register', payload);

export const loginWithMpin = (mobile: string, mpin: string, device_id: string) =>
  api.post('/auth/login', { mobile_no: mobile, mpin, device_id });

export const refreshAccessToken = (refresh_token: string, device_id: string) =>
  api.post('/auth/token/refresh', { refresh_token, device_id });

export const logoutApi = () => api.post('/auth/logout');

export const sendMpinResetOtp = (mobile: string) =>
  api.post('/auth/mpin/reset/otp', { mobile_no: mobile });

export const resetMpin = (payload: {
  mobile: string;
  otp: string;
  new_mpin: string;
  new_mpin_confirm: string;
}) => api.post('/auth/mpin/reset', {
  mobile_no: payload.mobile,
  otp: payload.otp,
  new_mpin: payload.new_mpin,
  new_mpin_confirm: payload.new_mpin_confirm,
});

/** Enable or disable biometric login for this account on the server. */
export const updateBiometricEnabled = (enabled: boolean) =>
  api.put('/profile/biometric', { enabled });
