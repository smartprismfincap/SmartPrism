import { create } from 'zustand';

/**
 * Caches the /config/app response after first load.
 * Consumed by useIdleTimer (sessionIdleMinutes) and PayQRScreen (allowPartialPayment).
 */
interface ConfigState {
  allowPartialPayment: boolean;
  sessionIdleMinutes:  number;
  upiMerchantName:     string;
  loaded:              boolean;
  setConfig: (cfg: Partial<Omit<ConfigState, 'setConfig' | 'loaded'>>) => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  allowPartialPayment: true,
  sessionIdleMinutes:  10,
  upiMerchantName:     '',
  loaded:              false,

  setConfig: (cfg) => set({ ...cfg, loaded: true }),
}));
