'use client';

import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import { ButtonLink, Empty, ErrorText, Input, Loading, SectionTitle, cx } from '@/components/ui';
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
      {/* hero */}
      <section className="grid items-center gap-8 overflow-hidden rounded-[32px] bg-gradient-to-br from-brand-soft via-peach to-sun-soft p-6 md:grid-cols-[1.05fr_1fr] md:p-10">
        <div>
          <span className="inline-flex rounded-full bg-white/80 px-3 py-1.5 text-[13px] font-semibold text-brand">✿ Fresh from local makers</span>
          <h1 className="mt-5 font-display text-5xl leading-[1.02] font-extrabold tracking-tight md:text-7xl">
            Little finds,
            <br />
            <span className="text-brand">big joy.</span>
          </h1>
          <p className="mt-5 max-w-md text-[17px] text-ink-2">
            Handpicked goodies from small Thai sellers. Found something you love? Share the link and earn when friends buy.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="#shop" size="lg">Start shopping</ButtonLink>
            <ButtonLink href="/affiliate" size="lg" variant="secondary">Earn with links</ButtonLink>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/illustrations/hero.jpg" alt="" className="aspect-[16/10] w-full rounded-[28px] object-cover shadow-pop" />
      </section>

      {/* filters */}
      <section id="shop" className="mt-14 scroll-mt-24">
        <SectionTitle
          actions={
            <Input
              type="search"
              placeholder="Search for something nice…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full max-w-xs rounded-full"
              aria-label="Search products"
            />
          }
        >
          Shop by mood
        </SectionTitle>
        <div className="mb-7 flex flex-wrap gap-2">
          {[{ id: '', name: 'Everything' }, ...(categories ?? [])].map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={cx(
                'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                category === c.id ? 'bg-ink text-white' : 'bg-white text-ink-2 ring-[1.5px] ring-line ring-inset hover:bg-peach',
              )}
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
          <Empty image="/illustrations/buyer.jpg">
            <p className="font-display text-xl font-bold text-ink">Nothing here… yet!</p>
            <p className="mt-1">Try another word or category.</p>
          </Empty>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.data.map((p) => <ProductCard key={p.id} product={p} categoryName={names[p.categoryId]} />)}
          </div>
        )}
      </section>

      {/* affiliate banner */}
      <section className="mt-16 grid items-center gap-6 overflow-hidden rounded-[32px] bg-ink p-6 text-white md:grid-cols-[220px_1fr_auto] md:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/illustrations/affiliate.jpg" alt="" className="aspect-square w-full max-w-[220px] rounded-3xl object-cover" />
        <div>
          <h2 className="font-display text-3xl font-extrabold md:text-4xl">
            Love it? <span className="text-sun">Share it.</span>
          </h2>
          <p className="mt-2 max-w-lg text-peach/85">
            Join our affiliate program, share product links on TikTok, IG or LINE, and earn up to 10% on every order.
          </p>
        </div>
        <ButtonLink href="/affiliate" size="lg" className="bg-sun text-ink hover:bg-sun/90">Join for free</ButtonLink>
      </section>
    </>
  );
}
