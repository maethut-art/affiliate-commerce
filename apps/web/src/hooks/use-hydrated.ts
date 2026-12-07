import { useSyncExternalStore } from 'react';

const noop = () => () => {};
/** false during prerender/SSR and the first client render, true afterwards. Gate localStorage-backed UI on it. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);
