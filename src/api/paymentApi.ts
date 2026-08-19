import api from './client';

export const generateQr = (applicationCode: string, amount: number, emiCode?: string) =>
  api.post('/payments/qr', {
    application_code: applicationCode,
    amount,
    ...(emiCode ? { emi_code: emiCode } : {}),
  });

export const submitCallback = (payload: {
  application_code: string;
  txn_id: string;
  response_code: string;
  status?: string;
}) => api.post('/payments/callback', payload);

export const getAppConfig = () =>
  api.get('/config/app');

export const updatePushToken = (push_token: string) =>
  api.post('/profile/push-token', { push_token });

export const deleteProfile = () =>
  api.delete('/profile');

export const updateProfile = (payload: { biometric_enabled?: boolean; push_token?: string }) =>
  api.put('/profile', payload);
