'use client';

import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import { Empty, ErrorText, Input, Loading, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { useCategories, useCategoryNames } from '@/lib/queries';
import type { Product } from '@/lib/types';

export function Catalog() {
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const { data: categories } = useCategories();
  const names = useCategoryNames();

  const params = new URLSearchParams();
  if (category) params.set('categoryId', category);
  if (q) params.set('q', q);
  const products = useQuery({
    queryKey: ['products', category, q],
    queryFn: () => api<Product[]>(`/products?${params}`),
  });

  return (
    <>
      <PageHeader title="Shop" description="Shop products from local sellers. Affiliates can get a referral link for any product." />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Input placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        {[{ id: '', name: 'All' }, ...(categories ?? [])].map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`rounded-full px-3 py-1 text-sm ${category === c.id ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'}`}
          >
            {c.name}
          </button>
        ))}
      </div>
      {products.isPending ? (
        <Loading />
      ) : products.error ? (
        <ErrorText error={products.error} />
      ) : products.data.length === 0 ? (
        <Empty>No products match.</Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.data.map((p) => <ProductCard key={p.id} product={p} categoryName={names[p.categoryId]} />)}
        </div>
      )}
    </>
  );
}
