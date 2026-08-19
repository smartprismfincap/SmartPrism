import api from './client';

export const sendOtp = (mobile: string) =>
  api.post('/auth/otp/send', { mobile });

export const verifyOtp = (mobile: string, otp: string) =>
  api.post('/auth/otp/verify', { mobile, otp });

export const register = (payload: {
  mobile: string;
  otp_token: string;
  dob: string;
  mpin: string;
}) => api.post('/auth/register', payload);

export const loginWithMpin = (mobile: string, mpin: string, device_id: string) =>
  api.post('/auth/login', { mobile, mpin, device_id });

export const refreshAccessToken = (refresh_token: string, device_id: string) =>
  api.post('/auth/token/refresh', { refresh_token, device_id });

export const logoutApi = () => api.post('/auth/logout');

export const sendMpinResetOtp = (mobile: string) =>
  api.post('/auth/mpin/reset/otp', { mobile });

export const resetMpin = (payload: {
  mobile: string;
  otp_token: string;
  new_mpin: string;
}) => api.post('/auth/mpin/reset', payload);
