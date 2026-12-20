'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import { PromoCarousel, type PromoSlide } from '@/components/promo-carousel';
import { Button, ButtonLink, Empty, ErrorText, Input, Loading, SectionTitle, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { useCategories, useCategoryNames } from '@/lib/queries';
import type { Product, ShopProfile, ShopSearchItem } from '@/lib/types';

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
  // Shops whose name matches the search show first, above the products.
  const shops = useQuery({
    queryKey: ['shops', 'search', q],
    queryFn: () => api<ShopSearchItem[]>(`/shops?${new URLSearchParams({ q })}`),
    enabled: q.length > 0,
  });
  const shopHits = q ? (shops.data ?? []) : [];

  // Banner slides. Category slides use a real product photo from that category.
  const everything = useQuery({ queryKey: ['products', '', ''], queryFn: () => api<Product[]>('/products') });
  const photoOf = (categoryId: string) => everything.data?.find((p) => p.categoryId === categoryId && p.imageUrl)?.imageUrl ?? undefined;
  const browse = (categoryId: string) => {
    setCategory(categoryId);
    setSearch('');
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  };
  const slides: PromoSlide[] = [
    {
      id: 'welcome',
      eyebrow: '✿ Fresh from local makers',
      title: <>Little finds,<br /><span className="text-brand">big joy.</span></>,
      body: 'Handpicked goodies from small Thai sellers. Found something you love? Share the link and earn when friends buy.',
      actions: (
        <>
          <ButtonLink href="#shop" size="lg">Start shopping</ButtonLink>
          <ButtonLink href="/affiliate" size="lg" variant="secondary">Earn with links</ButtonLink>
        </>
      ),
      image: '/illustrations/hero.jpg',
      tone: 'bg-gradient-to-br from-brand-soft via-peach to-sun-soft',
    },
    {
      id: 'gadgets',
      eyebrow: '⚡ Gadget picks',
      title: <>Tech that<br /><span className="text-teal">keeps up.</span></>,
      body: 'Wireless earbuds, fast-charging power banks and more everyday tech from local sellers.',
      actions: <Button size="lg" onClick={() => browse('electronics')}>Shop electronics</Button>,
      image: photoOf('electronics'),
      imageAlt: 'Electronics on sale',
      tone: 'bg-gradient-to-br from-teal-soft via-cream to-sun-soft',
    },
    {
      id: 'handmade',
      eyebrow: '✿ Handmade in Chiang Mai',
      title: <>Made by hand,<br /><span className="text-olive">made to last.</span></>,
      body: 'Celadon mugs, natural indigo cotton and woven rattan from northern Thai makers.',
      actions: <Button size="lg" onClick={() => browse('home')}>Shop home & living</Button>,
      image: photoOf('home'),
      imageAlt: 'Handmade home goods',
      tone: 'bg-gradient-to-br from-olive-soft via-cream to-peach',
    },
    {
      id: 'affiliate',
      eyebrow: '★ For creators',
      title: <>Love it?<br /><span className="text-sun">Share it.</span></>,
      body: 'Join our affiliate program, share product links on TikTok, IG or LINE, and earn commission on every order.',
      actions: <ButtonLink href="/affiliate" size="lg" className="bg-sun text-ink hover:bg-sun/90">Join for free</ButtonLink>,
      image: '/illustrations/affiliate.jpg',
      imageAlt: 'A creator filming a product review',
      tone: 'bg-ink',
      dark: true,
    },
    {
      id: 'sell',
      eyebrow: '🛍 Sell with us',
      title: <>Open your shop<br /><span className="text-brand">today.</span></>,
      body: 'List products in minutes, ship to buyers across Thailand, and let creators promote them for you.',
      actions: <ButtonLink href="/register" size="lg">Start selling</ButtonLink>,
      image: '/illustrations/seller.jpg',
      imageAlt: 'A seller packing orders',
      tone: 'bg-gradient-to-br from-sun-soft via-peach to-brand-soft',
    },
  ];

  return (
    <>
      <h1 className="sr-only">shop-shap: little finds from local makers</h1>
      <PromoCarousel slides={slides} />

      {/* filters */}
      <section id="shop" className="mt-14 scroll-mt-24">
        <SectionTitle
          actions={
            <Input
              type="search"
              placeholder="Search products or shops…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full max-w-xs rounded-full"
              aria-label="Search products and shops"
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

        {shopHits.length > 0 && <ShopResults shops={shopHits} categoryName={names} />}
        {shopHits.length > 0 && <h3 className="mb-4 font-display text-xl font-bold tracking-tight">All products</h3>}

        {products.isPending ? (
          <Loading />
        ) : products.error ? (
          <ErrorText error={products.error} />
        ) : products.data.length === 0 && shopHits.length > 0 ? (
          <p className="text-ink-2">No products match in this category. Open a shop above to see everything it sells.</p>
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
    </>
  );
}

/** Shops matching the search, each in its own block with its best sellers, apart from the products below. */
function ShopResults({ shops, categoryName }: { shops: ShopSearchItem[]; categoryName: Record<string, string> }) {
  return (
    <div className="mb-12 space-y-5">
      <h3 className="font-display text-xl font-bold tracking-tight">Shops</h3>
      {shops.map((s) => <ShopResult key={s.id} shop={s} categoryName={categoryName} />)}
    </div>
  );
}

/** How many of a shop's best sellers show in its block. */
const SHOP_PREVIEW = 4;

function ShopResult({ shop, categoryName }: { shop: ShopSearchItem; categoryName: Record<string, string> }) {
  // Same query as the shop page, so opening the shop afterwards is instant.
  const profile = useQuery({ queryKey: ['shop', shop.id, 'public'], queryFn: () => api<ShopProfile>(`/shops/${shop.id}`) });
  const products = profile.data?.products.slice(0, SHOP_PREVIEW) ?? [];
  return (
    <section className="rounded-[28px] border border-line bg-gradient-to-br from-brand-soft/60 via-peach/60 to-sun-soft/60 p-4 md:p-5" aria-label={shop.name}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white font-display text-xl font-extrabold text-brand shadow-soft" aria-hidden>
          {shop.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <Link href={`/shops/${shop.id}`} className="block truncate font-display text-2xl font-bold tracking-tight hover:text-brand">{shop.name}</Link>
          <div className="text-sm text-ink-2">
            {shop.products} {shop.products === 1 ? 'product' : 'products'} · {shop.sold.toLocaleString()} sold
          </div>
        </div>
        <ButtonLink href={`/shops/${shop.id}`} variant="secondary">Visit shop →</ButtonLink>
      </div>
      {profile.isPending ? (
        <Loading />
      ) : profile.error ? (
        <ErrorText error={profile.error} />
      ) : products.length === 0 ? (
        <p className="mt-4 text-sm text-ink-2">This shop has nothing on sale yet.</p>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} categoryName={categoryName[p.categoryId]} />)}
        </div>
      )}
      {shop.products > SHOP_PREVIEW && (
        <Link href={`/shops/${shop.id}`} className="mt-4 block text-center text-sm font-semibold text-brand hover:underline">
          See all {shop.products} products from {shop.name} →
        </Link>
      )}
    </section>
  );
}
