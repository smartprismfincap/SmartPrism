import { EMIItem } from '../components/ScheduleSummaryBar';

export interface ScheduleStats {
  total:         number;
  paid:          number;
  overdue:       number;
  remaining:     number;
  overdueAmount: number;
}

function normStatus(status: EMIItem['status']): string {
  return (status ?? 'UPCOMING').toUpperCase();
}

/** Same counts as ScheduleSummaryBar — derived from per-EMI schedule status. */
export function computeScheduleStats(schedule: EMIItem[]): ScheduleStats {
  const total     = schedule.length;
  const paid      = schedule.filter((e) => normStatus(e.status) === 'PAID').length;
  const overdue   = schedule.filter((e) => normStatus(e.status) === 'OVERDUE').length;
  const partial   = schedule.filter((e) => normStatus(e.status) === 'PARTIAL').length;
  const remaining = schedule.filter((e) => normStatus(e.status) === 'UPCOMING').length;

  const overdueAmount = schedule
    .filter((e) => {
      const s = normStatus(e.status);
      return s === 'OVERDUE' || s === 'PARTIAL';
    })
    .reduce((sum, e) => {
      const due = Number(e.emi_amount ?? 0) - Number(e.amount_paid ?? 0);
      return sum + Math.max(0, due);
    }, 0);

  return { total, paid, overdue: overdue + partial, remaining, overdueAmount };
}
