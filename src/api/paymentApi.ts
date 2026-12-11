import api from './client';
import { registeredMobileHeaders } from './loanApi';

/** Open-amount UPI — customer enters the amount in their payment app. */
export const UPI_OPEN_AMOUNT = 0;

export interface QrPaymentData {
  upi_uri:       string;
  qr_data_uri?:  string;
  amount:        number;
  loan_no:       string;
  borrower_name: string;
  company_name?: string;
  vpa?:          string;
  txn_ref?:      string;
}

export const generateQr = async (
  applicationCode: string,
  amount: number = UPI_OPEN_AMOUNT,
  emiCode?: string,
) =>
  api.post<{ data: QrPaymentData }>('/payments/qr', {
    application_code: applicationCode,
    amount,
    ...(emiCode ? { emi_code: emiCode } : {}),
  }, { headers: await registeredMobileHeaders() });

export const sendPaymentSmsLink = async (
  applicationCode: string,
  mobile: string,
  amount: number = UPI_OPEN_AMOUNT,
) =>
  api.post('/payments/sms-link', {
    application_code: applicationCode,
    mobile,
    amount,
  }, {
    headers: await registeredMobileHeaders(),
  });

export const submitCallback = async (payload: {
  application_code: string;
  txn_id: string;
  txn_ref?: string;
  response_code: string;
  status?: string;
}) => api.post('/payments/callback', payload, { headers: await registeredMobileHeaders() });

export interface VersionCheckData {
  upd_required: number;
  upd_request: number;
  ver_upd: number;
  download_link: string;
}

export const checkAppVersion = (version: string) =>
  api.post<{ data: VersionCheckData }>('/config/version', { version });

export const getAppConfig = () =>
  api.get('/config/app');

export const updatePushToken = (push_token: string) =>
  api.post('/profile/push-token', { push_token });

export const deleteProfile = (mpin: string) =>
  api.delete('/profile', { data: { mpin } });

export const updateProfile = (payload: { biometric_enabled?: boolean; push_token?: string }) =>
  api.put('/profile', payload);
