import { Suspense } from 'react';
import { RequireRole } from '@/components/require-role';
import { SubNav } from '@/components/sub-nav';

const ITEMS = [
  { href: '/admin', label: 'Overview', exact: true },
  { href: '/admin/shops', label: 'Shops' },
  { href: '/admin/affiliates', label: 'Affiliates' },
  { href: '/admin/commissions', label: 'Commissions' },
  { href: '/admin/payouts', label: 'Payouts' },
  { href: '/admin/rates', label: 'Fees' },
];

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <RequireRole roles={['ADMIN']}>
      <Suspense fallback={<div className="mb-8 h-10" />}>
        <SubNav items={ITEMS} />
      </Suspense>
      {children}
    </RequireRole>
  );
}
