import api from './client';
import { REGISTERED_MOBILE_KEY, useAuthStore } from '../stores/authStore';
import { storageGet } from '../utils/storage';

/**
 * Loan APIs — application_code is a PATH segment (matches CI4 routes).
 * Ownership is enforced server-side using the JWT `mobile` claim and/or
 * `X-Registered-Mobile` (from AsyncStorage key `spf_registered_mobile`).
 *
 *   GET /loans                              → { loans[], count }  (all customer codes)
 *   GET /loans/{application_code}           → { loan }
 *   GET /loans/{application_code}/schedule  → { summary, schedule[] }
 *   GET /loans/{application_code}/receipts  → { receipts[], count }
 *
 * Each loan row includes: customer_code, customer_name (ci_customer.pan_name),
 * emi_start_date, emi_end_date (last schedule due date).
 */

/** Read spf_registered_mobile from Zustand, then AsyncStorage fallback. */
export async function registeredMobileHeaders(): Promise<Record<string, string>> {
  let mobile = useAuthStore.getState().registeredMobile?.trim() ?? '';
  if (!mobile) {
    mobile = (await storageGet(REGISTERED_MOBILE_KEY))?.trim() ?? '';
  }
  return /^\d{10}$/.test(mobile) ? { 'X-Registered-Mobile': mobile } : {};
}

export const getLoans = async () =>
  api.get('/loans', { headers: await registeredMobileHeaders() });

export const getLoanDetail = async (applicationCode: string) =>
  api.get(`/loans/${encodeURIComponent(applicationCode)}`, {
    headers: await registeredMobileHeaders(),
  });

export const getLoanSchedule = async (applicationCode: string) =>
  api.get(`/loans/${encodeURIComponent(applicationCode)}/schedule`, {
    headers: await registeredMobileHeaders(),
  });

export const getReceipts = async (applicationCode: string) =>
  api.get(`/loans/${encodeURIComponent(applicationCode)}/receipts`, {
    headers: await registeredMobileHeaders(),
  });

export interface UnmappedPayment {
  id:            number;
  loan_no:       string;
  customer_name: string;
  txn_date:      string;
  amount:        number;
  ref_number:    string;
  payer_va:      string;
  txn_source:    string;
  is_cancelled:  boolean;
}

export const getUnmappedPayments = async (applicationCode: string) =>
  api.get<{ data: { receipts: UnmappedPayment[]; count: number; loan_no: string } }>(
    `/loans/${encodeURIComponent(applicationCode)}/unmapped-payments`,
    { headers: await registeredMobileHeaders() },
  );
