// Shopping cart state.
// Guests: line items are kept in localStorage and priced by the server via /cart/quote.
// Signed-in users: the cart lives in the database (/api/cart) and follows them across devices.
// Either way all prices and totals shown come from the server.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, getErrorMessage } from '../services/api';
import { lineKey } from '../utils/format';

const emptyTotals = { subtotal: 0, discount: 0, shippingFee: 0, tax: 0, total: 0, coupon: null, couponError: null, shippingOptions: null, freeShippingThreshold: 0 };

export const useCartStore = create(
  persist(
    (set, get) => ({
      guestItems: [], // [{ productId, variantId, quantity }]
      items: [], // priced lines from the server
      totals: emptyTotals,
      couponCode: '',
      deliveryMethod: 'STANDARD',
      loading: false,
      loaded: false,
      isAuthed: false,


      setAuthed: (isAuthed) => set({ isAuthed }),

      refresh: async () => {
        const { isAuthed, guestItems, couponCode, deliveryMethod } = get();
        if (!isAuthed && guestItems.length === 0) {
          set({ items: [], totals: emptyTotals, loaded: true });
          return;
        }
        set({ loading: true });
        try {
          const { data } = await api.post('/cart/quote', {
            items: isAuthed ? undefined : guestItems,
            couponCode: couponCode || undefined,
            deliveryMethod,
          });
          const { items, lines, issues, ...totals } = data.quote;
          const priced = (items || lines || []).map((l) => ({ ...l, id: l.id || lineKey(l.productId, l.variantId) }));
          // Drop guest lines the server no longer knows about (deleted products)
          if (!isAuthed) {
            const known = new Set(priced.map((p) => p.id));
            const cleaned = guestItems.filter((g) => known.has(lineKey(g.productId, g.variantId)));
            if (cleaned.length !== guestItems.length) set({ guestItems: cleaned });
          }
          set({ items: priced, totals: { ...emptyTotals, ...totals }, loaded: true });
        } catch (err) {
          set({ loaded: true });
          console.warn('cart refresh failed', getErrorMessage(err));
        } finally {
          set({ loading: false });
        }
      },

      add: async ({ productId, variantId = null, quantity = 1 }) => {
        if (get().isAuthed) {
          await api.post('/cart', { productId, variantId, quantity });
        } else {
          const key = lineKey(productId, variantId);
          const guestItems = [...get().guestItems];
          const existing = guestItems.find((g) => lineKey(g.productId, g.variantId) === key);
          if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
          else guestItems.push({ productId, variantId, quantity });
          set({ guestItems });
        }
        await get().refresh();
      },

      update: async (id, quantity) => {
        if (get().isAuthed) {
          await api.patch(`/cart/items/${id}`, { quantity });
        } else {
          set({ guestItems: get().guestItems.map((g) => (lineKey(g.productId, g.variantId) === id ? { ...g, quantity } : g)) });
        }
        await get().refresh();
      },

      remove: async (id) => {
        if (get().isAuthed) await api.delete(`/cart/items/${id}`);
        else set({ guestItems: get().guestItems.filter((g) => lineKey(g.productId, g.variantId) !== id) });
        await get().refresh();
      },

      applyCoupon: async (code) => {
        set({ couponCode: code.trim().toUpperCase() });
        await get().refresh();
        const { couponError } = get().totals;
        if (couponError) set({ couponCode: '' });
        return couponError;
      },
      removeCoupon: async () => {
        set({ couponCode: '' });
        await get().refresh();
      },
      setDeliveryMethod: async (deliveryMethod) => {
        set({ deliveryMethod });
        await get().refresh();
      },

      /** After login: move guest items into the server cart. */
      mergeGuestCart: async () => {
        const { guestItems } = get();
        set({ isAuthed: true });
        if (guestItems.length) {
          try {
            await api.post('/cart/merge', { items: guestItems });
          } catch (err) {
            console.warn('cart merge failed', getErrorMessage(err));
          }
          set({ guestItems: [] });
        }
        await get().refresh();
      },

      /** After logout or a completed order. */
      reset: ({ keepAuth = false } = {}) => set({ items: [], totals: emptyTotals, couponCode: '', isAuthed: keepAuth ? get().isAuthed : false }),
    }),
    {
      name: 'layla-cart',
      partialize: (s) => ({ guestItems: s.guestItems, couponCode: s.couponCode, deliveryMethod: s.deliveryMethod }),
    },
  ),
);

export const useCartCount = () =>
  useCartStore((s) => (s.isAuthed || s.items.length ? s.items.reduce((n, i) => n + i.quantity, 0) : s.guestItems.reduce((n, i) => n + i.quantity, 0)));
