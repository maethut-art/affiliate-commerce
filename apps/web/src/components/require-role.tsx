'use client';

import type { ReactNode } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import type { Role } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { ButtonLink, Empty, Loading } from './ui';

/** Client-side gate for role pages. The API enforces the same roles; this only shapes the UI. */
export function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  if (!hydrated) return <Loading />;
  if (!user) {
    // Only reached after hydration, so `window` is available.
    const pathname = window.location.pathname;
    return (
      <div className="mx-auto max-w-md">
        <Empty image="/illustrations/buyer.jpg">
          <p className="font-display text-2xl font-bold text-ink">Log in to continue</p>
          <p className="mt-1">You’ll come right back to this page.</p>
          <ButtonLink href={`/login?next=${encodeURIComponent(pathname)}`} size="lg" className="mt-5">Log in</ButtonLink>
        </Empty>
      </div>
    );
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md">
        <Empty>This page is for {roles.join(' / ').toLowerCase()} accounts.</Empty>
      </div>
    );
  }
  return <>{children}</>;
}
