import { create } from 'zustand';
import { api } from '../services/api';

export const useWishlistStore = create((set, get) => ({
  ids: [],
  load: async () => {
    try {
      const { data } = await api.get('/wishlist');
      set({ ids: data.items.map((i) => i.product.id) });
    } catch {
      set({ ids: [] });
    }
  },
  has: (id) => get().ids.includes(id),
  toggle: async (id) => {
    const inList = get().ids.includes(id);
    set({ ids: inList ? get().ids.filter((x) => x !== id) : [...get().ids, id] }); // optimistic
    try {
      if (inList) await api.delete(`/wishlist/${id}`);
      else await api.post(`/wishlist/${id}`);
      return !inList;
    } catch (err) {
      set({ ids: inList ? [...get().ids, id] : get().ids.filter((x) => x !== id) });
      throw err;
    }
  },
  clear: () => set({ ids: [] }),
}));
