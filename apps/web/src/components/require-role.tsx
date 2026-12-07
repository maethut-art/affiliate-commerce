'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import type { Role } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { Card, Loading } from './ui';

/** Client-side gate for role pages. The API enforces the same roles; this only shapes the UI. */
export function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  if (!hydrated) return <Loading />;
  if (!user) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="text-stone-700">Please log in to continue.</p>
        <Link href="/login" className="mt-3 inline-block font-medium text-emerald-700 hover:underline">Log in →</Link>
      </Card>
    );
  }
  if (roles && !roles.includes(user.role)) {
    return <Card className="mx-auto max-w-md text-center text-stone-700">This page is for {roles.join(' / ').toLowerCase()} accounts.</Card>;
  }
  return <>{children}</>;
}
