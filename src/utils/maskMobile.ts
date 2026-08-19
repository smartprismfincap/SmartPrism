/** Returns "XXXXXX{last4}" — never expose the full mobile number. */
export function maskMobile(mobile: string): string {
  if (!mobile || mobile.length < 4) return '**masked**';
  return 'XXXXXX' + mobile.slice(-4);
}
