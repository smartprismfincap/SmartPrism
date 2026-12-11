import { create } from 'zustand';

/**
 * Caches the /config/app response after first load.
 * Consumed by useIdleTimer (sessionIdleMinutes).
 */
interface ConfigState {
  allowPartialPayment:  boolean;
  sessionIdleMinutes:   number;
  upiMerchantName:      string;
  appBrandName:         string;
  companyContactName:   string;
  companyEmail:         string;
  companyPhone:         string;
  loaded:               boolean;
  setConfig: (cfg: Partial<Omit<ConfigState, 'setConfig' | 'loaded'>>) => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  allowPartialPayment:  true,
  sessionIdleMinutes:   10,
  upiMerchantName:      '',
  appBrandName:         '',
  companyContactName:   '',
  companyEmail:         '',
  companyPhone:         '',
  loaded:               false,

  setConfig: (cfg) => set({ ...cfg, loaded: true }),
}));
