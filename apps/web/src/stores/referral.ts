import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '@/lib/preview';

/** Attribution window: a ref code stays attached to checkouts for 30 days after the click (last click wins). */
export const REFERRAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

interface ReferralState {
  code: string | null;
  expiresAt: number | null;
  capture: (code: string) => void;
  /** Returns the code if still inside the window. Call from handlers/effects, not render. */
  active: () => string | null;
  clear: () => void;
}

export const useReferral = create<ReferralState>()(
  persist(
    (set, get) => ({
      code: null,
      expiresAt: null,
      capture: (code) => set({ code, expiresAt: Date.now() + REFERRAL_WINDOW_MS }),
      active: () => {
        const { code, expiresAt } = get();
        return code && expiresAt && expiresAt > Date.now() ? code : null;
      },
      clear: () => set({ code: null, expiresAt: null }),
    }),
    { name: 'ac-referral', storage: appStorage() },
  ),
);
