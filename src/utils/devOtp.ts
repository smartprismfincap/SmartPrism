/** Read dev_otp from API success envelope. */
export function extractDevOtp(response: { data?: { data?: { dev_otp?: unknown } } }): string | undefined {
  const otp = response?.data?.data?.dev_otp;
  return typeof otp === 'string' && /^\d{6}$/.test(otp) ? otp : undefined;
}
