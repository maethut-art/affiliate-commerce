import { Suspense } from 'react';
import { Loading } from '@/components/ui';
import { ShopPage } from './shop-page';

export default function ShopRoute() {
  return (
    <Suspense fallback={<Loading />}>
      <ShopPage />
    </Suspense>
  );
}
