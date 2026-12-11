import { VerifyLoan } from '../stores/authStore';
import { loanTypeLabel } from './loanTypeLabel';

export interface AppNotification {
  id:               string;
  title:            string;
  message:          string;
  applicationCode:  string;
  kind:             'overdue' | 'upcoming';
}

function loanLabel(loan: VerifyLoan): string {
  return loan.loan_account_no || loan.loan_no || loan.application_code;
}

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.ceil(diff / 86_400_000);
}

/** Client-side alerts from loan list until a notifications API exists. */
export function buildLoanNotifications(loans: VerifyLoan[]): AppNotification[] {
  const items: AppNotification[] = [];

  for (const loan of loans) {
    const account = loanLabel(loan);
    const product = loan.loan_type_label ?? loanTypeLabel(loan.loan_type);
    const overdue = Number(loan.overdue_count ?? 0);

    if (overdue > 0) {
      items.push({
        id:              `${loan.application_code}-overdue`,
        title:           'Overdue EMI',
        message:         `${overdue} overdue EMI${overdue > 1 ? 's' : ''} on ${account} (${product}).`,
        applicationCode: loan.application_code,
        kind:            'overdue',
      });
    }

    const nextDate = loan.next_emi_date?.trim();
    if (nextDate) {
      const days = daysUntil(nextDate);
      if (days >= 0 && days <= 7) {
        items.push({
          id:              `${loan.application_code}-upcoming`,
          title:           days === 0 ? 'EMI due today' : 'Upcoming EMI',
          message:         days === 0
            ? `EMI is due today for ${account} (${product}).`
            : `EMI due in ${days} day${days > 1 ? 's' : ''} for ${account} (${product}).`,
          applicationCode: loan.application_code,
          kind:            'upcoming',
        });
      }
    }
  }

  return items;
}
