/** Mask mobile — show last 3 digits; earlier digits as XXX groups. e.g. 9876543210 → XXX XXX XXX 210 */
export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length < 3) return '—';

  const last3  = digits.slice(-3);
  const hidden = digits.length - 3;
  const groups = Math.ceil(hidden / 3);
  const masked = Array.from({ length: groups }, () => 'XXX').join(' ');

  return `${masked} ${last3}`;
}
