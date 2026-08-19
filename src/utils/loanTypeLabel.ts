const LABELS: Record<string, string> = {
  HL:  'Home Loan',
  GL:  'Gold Loan',
  PL:  'Personal Loan',
  VL:  'Vehicle Loan',
  BL:  'Business Loan',
  LAP: 'Loan Against Property',
};

export function loanTypeLabel(code: string): string {
  return LABELS[code?.toUpperCase()] ?? code ?? 'Loan';
}
