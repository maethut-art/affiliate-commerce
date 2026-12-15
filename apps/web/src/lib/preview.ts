import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/**
 * Journey previews. The /journey page embeds real pages in iframes with ?preview_as=<account>.
 * Inside such an iframe the app keeps login, bag and referral in memory only, acts as that demo
 * account and reads mock data (lib/preview-mock.ts) instead of calling the API. So every preview
 * shows a full screen instantly, and the real session and data are never touched.
 */

export const PREVIEW_PARAM = 'preview_as';
export const DEMO_ACCOUNTS = {
  buyer: { email: 'buyer@demo.test', label: 'Buyer' },
  seller: { email: 'seller@demo.test', label: 'Seller' },
  affiliate: { email: 'affiliate@demo.test', label: 'Affiliate' },
  admin: { email: 'admin@demo.test', label: 'Admin' },
  /** A buyer whose affiliate application is waiting for review. */
  applicant: { email: 'pending@demo.test', label: 'Applicant' },
} as const;
export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

/** 'guest', a demo account, or null when this page is not a journey preview. Only honoured inside an iframe. */
export const previewAs: DemoAccount | 'guest' | null = (() => {
  if (typeof window === 'undefined' || window.self === window.top) return null;
  const v = new URLSearchParams(window.location.search).get(PREVIEW_PARAM);
  return v === 'guest' || (v !== null && v in DEMO_ACCOUNTS) ? (v as DemoAccount | 'guest') : null;
})();

/** Inside a preview, which part of the page to show open, e.g. 'apply' or 'new-product'. */
export const previewOpen: string | null = previewAs ? new URLSearchParams(window.location.search).get('preview_open') : null;

const memory = new Map<string, string>();
const memoryStorage: StateStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};

/** Storage for persisted stores: localStorage normally, memory inside a journey preview. */
export const appStorage = () => createJSONStorage(() => (previewAs ? memoryStorage : localStorage));
