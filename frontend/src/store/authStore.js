import { create } from 'zustand';
import { api } from '../services/api';
import { useCartStore } from './cartStore';
import { useWishlistStore } from './wishlistStore';

const afterSignIn = async () => {
  await useCartStore.getState().mergeGuestCart();
  useWishlistStore.getState().load();
};

export const useAuthStore = create((set, get) => ({
  user: null,
  initialized: false,

  init: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user });
      if (data.user) await afterSignIn();
      else await useCartStore.getState().refresh();
    } catch {
      set({ user: null });
      await useCartStore.getState().refresh();
    } finally {
      set({ initialized: true });
    }
  },

  login: async (values) => {
    const { data } = await api.post('/auth/login', values);
    set({ user: data.user });
    await afterSignIn();
    return data.user;
  },

  register: async (values) => {
    const { data } = await api.post('/auth/register', values);
    set({ user: data.user });
    await afterSignIn();
    return data.user;
  },

  setUser: (user) => set({ user }),

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      set({ user: null });
      useCartStore.getState().reset();
      useWishlistStore.getState().clear();
      await useCartStore.getState().refresh();
    }
  },

  isAdmin: () => get().user?.role === 'ADMIN',
}));
