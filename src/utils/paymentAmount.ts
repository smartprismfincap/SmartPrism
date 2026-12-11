/** Suggested default when opening a payment screen. */
export function defaultPaymentAmount(
  suggested?: number,
  overdue?: number,
  emi?: number,
): number {
  if (suggested != null && suggested > 0) return suggested;
  if (overdue != null && overdue > 0) return overdue;
  return emi != null && emi > 0 ? emi : 0;
}

export function parsePaymentAmount(raw: string): number {
  const n = parseFloat(raw.replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : Math.round(n * 100) / 100;
}

export function isPaymentAmountValid(
  amount: number,
  opts: { minAmount: number; maxAmount?: number },
): boolean {
  if (amount < opts.minAmount) return false;
  if (opts.maxAmount != null && opts.maxAmount > 0 && amount > opts.maxAmount) return false;
  return true;
}
