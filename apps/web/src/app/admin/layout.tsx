import { Suspense } from 'react';
import { RequireRole } from '@/components/require-role';
import { SubNav } from '@/components/sub-nav';

const ITEMS = [
  { href: '/admin/affiliates', label: 'Affiliates' },
  { href: '/admin/commissions', label: 'Commissions' },
  { href: '/admin/payouts', label: 'Payouts' },
  { href: '/admin/rates', label: 'Commission rates' },
];

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <RequireRole roles={['ADMIN']}>
      <Suspense fallback={<div className="mb-6 h-10" />}>
        <SubNav items={ITEMS} />
      </Suspense>
      {children}
    </RequireRole>
  );
}
