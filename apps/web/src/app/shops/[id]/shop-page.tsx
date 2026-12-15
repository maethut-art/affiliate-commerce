'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useDeferredValue, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import { Badge, Card, Empty, ErrorText, Input, Loading, Select, StatusBadge, Tabs } from '@/components/ui';
import { useHydrated } from '@/hooks/use-hydrated';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useCategoryNames } from '@/lib/queries';
import type { AdminShopProfile, OrderStatus, Product, ShopProfile } from '@/lib/types';
import { useAuth } from '@/stores/auth';

const SORTS = {
  popular: { label: 'Best selling', by: (a: Product, b: Product) => (b.sold ?? 0) - (a.sold ?? 0) },
  newest: { label: 'Newest', by: (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt) },
  cheap: { label: 'Price: low to high', by: (a: Product, b: Product) => a.price - b.price },
  pricey: { label: 'Price: high to low', by: (a: Product, b: Product) => b.price - a.price },
};
type Sort = keyof typeof SORTS;

const joined = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** A shop's page: who they are and everything they sell. Admins also see the shop's orders, money and hidden products. */
export function ShopPage() {
  const { id } = useParams<{ id: string }>();
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const isAdmin = hydrated && user?.role === 'ADMIN';
  const isOwner = hydrated && user?.id === id;
  const profile = useQuery({
    queryKey: ['shop', id, isAdmin ? 'admin' : 'public'],
    queryFn: () => (isAdmin ? api<AdminShopProfile>(`/admin/shops/${id}`) : api<ShopProfile>(`/shops/${id}`)),
    enabled: hydrated,
  });

  if (!hydrated || profile.isPending) return <Loading />;
  if (profile.error) return <ErrorText error={profile.error} />;
  const { shop, stats, products } = profile.data;
  const admin = isAdmin ? (profile.data as AdminShopProfile) : null;

  return (
    <>
      <Link href={isAdmin ? '/admin/shops' : '/'} className="text-sm font-semibold text-ink-3 hover:text-brand">← {isAdmin ? 'All shops' : 'Back to shop'}</Link>
      <section className="mt-5 flex flex-wrap items-center gap-6 rounded-[32px] bg-gradient-to-br from-brand-soft via-peach to-sun-soft p-7 md:p-9">
        <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-white font-display text-3xl font-extrabold text-brand shadow-soft" aria-hidden>
          {shop.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">{shop.name}</h1>
          <p className="mt-1 text-ink-2">On affiliate.commerce since {joined(shop.joinedAt)}{isOwner && ' · this is how shoppers see your shop'}</p>
        </div>
        <div className="flex gap-3">
          <Figure value={stats.products} label={admin ? 'products on sale' : 'products'} />
          <Figure value={stats.sold} label="sold" />
        </div>
      </section>

      {admin && <AdminPanel profile={admin} />}

      <Products products={products} />
    </>
  );
}

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-3xl bg-white/80 px-5 py-3 text-center shadow-soft">
      <div className="font-display text-3xl font-bold tabular-nums">{value.toLocaleString()}</div>
      <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{label}</div>
    </div>
  );
}

const STATUS_ORDER: OrderStatus[] = ['PAID', 'SHIPPED', 'COMPLETED', 'CANCELLED'];

/** Only admins: the shop's contact, orders and money. Money leaves out cancelled orders. */
function AdminPanel({ profile: { shop, stats } }: { profile: AdminShopProfile }) {
  const allOrders = STATUS_ORDER.reduce((s, k) => s + stats.orders[k], 0);
  const lines: [string, string, string][] = [
    ['Sales', money(stats.sales), 'what buyers paid'],
    ['Platform fees', `−${money(stats.platformFees)}`, 'GP, transaction fee, fee per order, VAT'],
    ['Affiliate commission', `−${money(stats.affiliateCommission)}`, 'from their campaigns'],
  ];
  return (
    <Card className="mt-6 ring-2 ring-ink/10">
      <div className="flex flex-wrap items-center gap-3">
        <Badge>Admin view</Badge>
        <span className="text-sm text-ink-2">Only admins see this.</span>
        <a href={`mailto:${shop.email}`} className="ml-auto text-sm font-semibold text-brand hover:underline">{shop.email}</a>
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Orders · {allOrders}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {STATUS_ORDER.map((s) => (
              <span key={s} className="inline-flex items-center gap-2 rounded-full bg-cream px-3 py-1.5">
                <StatusBadge status={s} />
                <span className="font-display font-bold tabular-nums">{stats.orders[s]}</span>
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-2">
            {stats.liveProducts} of {stats.products} products on sale
            {stats.products > stats.liveProducts && <> · {stats.products - stats.liveProducts} hidden (marked below)</>}
          </p>
        </div>
        <dl className="grid gap-1.5 rounded-2xl bg-cream px-5 py-4 text-sm">
          {lines.map(([label, amount, hint]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-ink-2">{label} <span className="text-xs text-ink-3">· {hint}</span></dt>
              <dd className="tabular-nums">{amount}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t border-line pt-1.5 font-semibold">
            <dt>Seller receives</dt>
            <dd className="font-display text-base font-bold tabular-nums">{money(stats.sellerReceives)}</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

/** Everything the shop sells, with search, category tabs and sorting. */
function Products({ products }: { products: Product[] }) {
  const names = useCategoryNames();
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim().toLowerCase());
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<Sort>('popular');
  const categories = [...new Set(products.map((p) => p.categoryId))];
  const shown = products
    .filter((p) => (!category || p.categoryId === category) && p.name.toLowerCase().includes(q))
    .sort(SORTS[sort].by);

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-display text-2xl font-bold tracking-tight md:text-[28px]">All products</h2>
        <div className="w-full sm:w-60"><Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this shop" aria-label="Search this shop" /></div>
        <div className="w-full sm:w-52"><Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort products">
          {(Object.keys(SORTS) as Sort[]).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}
        </Select></div>
      </div>
      {categories.length > 1 && (
        <Tabs
          value={category}
          onChange={setCategory}
          items={[{ value: '', label: 'All', count: products.length }, ...categories.map((c) => ({ value: c, label: names[c] ?? c, count: products.filter((p) => p.categoryId === c).length }))]}
        />
      )}
      {shown.length === 0 ? (
        <Empty>{products.length === 0 ? 'This shop has nothing on sale yet.' : 'No products match.'}</Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((p) => <ProductCard key={p.id} product={p} categoryName={names[p.categoryId]} />)}
        </div>
      )}
    </section>
  );
}
