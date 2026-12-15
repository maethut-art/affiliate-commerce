import Link from 'next/link';
import { money } from '@/lib/format';
import type { Product } from '@/lib/types';

export function ProductImage({ product, className = '' }: { product: Pick<Product, 'name' | 'imageUrl'>; className?: string }) {
  if (product.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.imageUrl} alt={product.name} className={`bg-peach object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br from-peach to-sun-soft font-display text-5xl font-extrabold text-brand/30 ${className}`} aria-hidden>
      {product.name.slice(0, 1)}
    </div>
  );
}

/** `product.sold`, when given, shows as “12 sold”. Hidden products (seen only by their seller and admins) are marked. */
export function ProductCard({ product, categoryName }: { product: Product; categoryName?: string }) {
  const soldOut = product.stock <= 0;
  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex flex-col rounded-3xl border border-line bg-white p-2.5 shadow-soft transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative overflow-hidden rounded-[18px]">
        <ProductImage product={product} className="aspect-[262/240] w-full transition-transform duration-300 group-hover:scale-105" />
        {soldOut && <span className="absolute top-3 left-3 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">Sold out</span>}
        {!product.active && <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink-2">Hidden</span>}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1.5">
        <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{categoryName ?? product.categoryId}</div>
        <div className="mt-0.5 text-[17px] font-semibold text-ink group-hover:text-brand">{product.name}</div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-display text-xl font-bold tabular-nums">
            {money(product.price)}
            {product.sold !== undefined && <span className="ml-2 font-sans text-xs font-medium text-ink-3">{product.sold.toLocaleString()} sold</span>}
          </span>
          <span className="flex size-9 items-center justify-center rounded-full bg-brand text-xl font-bold text-white transition group-hover:rotate-90" aria-hidden>+</span>
        </div>
      </div>
    </Link>
  );
}
