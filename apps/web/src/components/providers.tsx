'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { previewAs } from '@/lib/preview';
import { MOCK_CART, MOCK_USERS } from '@/lib/preview-mock';
import { useAuth } from '@/stores/auth';
import { useCart } from '@/stores/cart';

// Inside a /journey preview, act as the requested demo account with a full bag. These stores are
// memory-only in previews, so this never touches the real session.
if (previewAs && previewAs !== 'guest') {
  useAuth.setState({ token: 'preview', user: MOCK_USERS[previewAs] });
  if (previewAs === 'buyer') useCart.setState({ lines: MOCK_CART });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
