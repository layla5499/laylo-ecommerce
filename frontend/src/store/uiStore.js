import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../services/api';
import { setCurrency } from '../utils/format';

const prefersDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: prefersDark() ? 'dark' : 'light',
      toggle: () => {
        const theme = get().theme === 'dark' ? 'light' : 'dark';
        document.documentElement.classList.toggle('dark', theme === 'dark');
        set({ theme });
      },
    }),
    {
      name: 'layla-theme',
      onRehydrateStorage: () => (state) => document.documentElement.classList.toggle('dark', state?.theme === 'dark'),
    },
  ),
);

export const useSettingsStore = create((set) => ({
  settings: null,
  paymentConfig: { methods: ['COD'], stripePublishableKey: null },
  load: async () => {
    try {
      const [s, p] = await Promise.all([api.get('/store/settings'), api.get('/payments/config')]);
      setCurrency(s.data.settings.currency);
      set({ settings: s.data.settings, paymentConfig: p.data });
    } catch {
      /* storefront still works with defaults */
    }
  },
  setSettings: (settings) => {
    setCurrency(settings.currency);
    set({ settings });
  },
}));
