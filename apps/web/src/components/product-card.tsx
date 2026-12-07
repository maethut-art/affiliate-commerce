import Link from 'next/link';
import { money } from '@/lib/format';
import type { Product } from '@/lib/types';

export function ProductImage({ product, className = '' }: { product: Pick<Product, 'name' | 'imageUrl' | 'categoryId'>; className?: string }) {
  if (product.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.imageUrl} alt={product.name} className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-stone-100 text-3xl font-semibold text-stone-300 ${className}`} aria-hidden>
      {product.name.slice(0, 1)}
    </div>
  );
}

export function ProductCard({ product, categoryName }: { product: Product; categoryName?: string }) {
  return (
    <Link href={`/products/${product.id}`} className="group overflow-hidden rounded-lg border border-stone-200 bg-white transition-shadow hover:shadow-md">
      <ProductImage product={product} className="aspect-[4/3] w-full" />
      <div className="p-4">
        <div className="text-xs text-stone-500">{categoryName ?? product.categoryId}</div>
        <div className="mt-0.5 font-medium text-stone-900 group-hover:text-emerald-800">{product.name}</div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="font-semibold tabular-nums">{money(product.price)}</span>
          <span className="text-xs text-stone-500">{product.stock > 0 ? `${product.stock} in stock` : 'Sold out'}</span>
        </div>
      </div>
    </Link>
  );
}
