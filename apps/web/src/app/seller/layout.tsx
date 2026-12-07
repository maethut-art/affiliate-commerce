import { Suspense } from 'react';
import { RequireRole } from '@/components/require-role';
import { SubNav } from '@/components/sub-nav';

export default function SellerLayout({ children }: LayoutProps<'/seller'>) {
  return (
    <RequireRole roles={['SELLER']}>
      <Suspense fallback={<div className="mb-6 h-10" />}>
        <SubNav items={[{ href: '/seller/products', label: 'Products' }, { href: '/seller/orders', label: 'Orders' }]} />
      </Suspense>
      {children}
    </RequireRole>
  );
}
