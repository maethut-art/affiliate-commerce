import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '@/lib/preview';

/** sellerId and imageUrl are optional so carts saved before they were added still load. */
export interface CartLine { productId: string; name: string; price: number; quantity: number; stock: number; sellerId?: string; imageUrl?: string | null }

interface CartState {
  lines: CartLine[];
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, quantity = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === line.productId);
          if (existing) {
            return { lines: s.lines.map((l) => (l === existing ? { ...l, ...line, quantity: Math.min(l.quantity + quantity, line.stock) } : l)) };
          }
          return { lines: [...s.lines, { ...line, quantity: Math.min(quantity, line.stock) }] };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({ lines: s.lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.max(1, Math.min(quantity, l.stock)) } : l)) })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
    }),
    { name: 'ac-cart', storage: appStorage() },
  ),
);
