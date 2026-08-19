import { create } from 'zustand';

export interface UpiCallbackParams {
  txnRef:       string;
  txnId:        string;
  responseCode: string;
  status:       string;
}

interface PaymentState {
  pendingCallback: UpiCallbackParams | null;
  handleUpiCallback: (params: UpiCallbackParams) => void;
  clearCallback:     () => void;
}

export const usePaymentStore = create<PaymentState>((set) => ({
  pendingCallback: null,

  handleUpiCallback: (params) => {
    set({ pendingCallback: params });
  },

  clearCallback: () => set({ pendingCallback: null }),
}));
