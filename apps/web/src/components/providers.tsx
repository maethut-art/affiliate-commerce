'use client';

import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import { api } from '@/lib/api';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, previewAs } from '@/lib/preview';
import type { AuthResult } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { Loading } from './ui';

/** The demo account a /journey preview should sign in as (null outside previews and for guest previews). */
const previewAccount = previewAs && previewAs !== 'guest' ? previewAs : null;

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <PreviewSignIn>{children}</PreviewSignIn>
    </QueryClientProvider>
  );
}

/** Inside a /journey preview, signs in as the requested demo account (in memory) before showing the page. */
function PreviewSignIn({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const [ready, setReady] = useState(!previewAccount);

  useEffect(() => {
    if (!previewAccount) return;
    const { email } = DEMO_ACCOUNTS[previewAccount];
    api<AuthResult>('/auth/login', { body: { email, password: DEMO_PASSWORD } })
      .then((r) => useAuth.getState().setAuth(r.accessToken, r.user))
      .catch(() => {}) // e.g. demo data was removed: the page shows as a guest
      .finally(() => {
        qc.clear();
        setReady(true);
      });
  }, [qc]);

  // Before hydration render as usual, so server and client HTML match.
  if (hydrated && !ready) return <Loading label={`Signing in as ${previewAccount}…`} />;
  return <>{children}</>;
}
