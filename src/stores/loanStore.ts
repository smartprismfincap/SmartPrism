import { create } from 'zustand';

export interface Loan {
  application_code: string;
  product_name: string;
  loan_amount: number;
  outstanding: number;
  status: string;
  disbursement_date: string | null;
}

interface LoanState {
  loans: Loan[];
  selectedLoan: Loan | null;
  setLoans: (loans: Loan[]) => void;
  selectLoan: (loan: Loan) => void;
  clearLoans: () => void;
}

export const useLoanStore = create<LoanState>((set) => ({
  loans: [],
  selectedLoan: null,
  setLoans: (loans) => set({ loans }),
  selectLoan: (loan) => set({ selectedLoan: loan }),
  clearLoans: () => set({ loans: [], selectedLoan: null }),
}));
