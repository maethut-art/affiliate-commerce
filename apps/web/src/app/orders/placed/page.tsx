import { Suspense } from 'react';
import { RequireRole } from '@/components/require-role';
import { Loading } from '@/components/ui';
import { OrderPlaced } from './order-placed';

export default function OrderPlacedPage() {
  return (
    <RequireRole roles={['BUYER', 'SELLER']}>
      <Suspense fallback={<Loading />}>
        <OrderPlaced />
      </Suspense>
    </RequireRole>
  );
}
