import { Suspense } from 'react';
import { Loading } from '@/components/ui';
import { ProductDetail } from './product-detail';

export default function ProductPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ProductDetail />
    </Suspense>
  );
}
