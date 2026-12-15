'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ProductCard, ProductImage } from '@/components/product-card';
import { Avatar, Badge, Button, ButtonLink, CheckIcon, ErrorText, Input, Loading, SectionTitle, Stepper } from '@/components/ui';
import { useHydrated } from '@/hooks/use-hydrated';
import { api, errorMessage } from '@/lib/api';
import { affiliateUrl, money } from '@/lib/format';
import { useCategoryNames, useMyAffiliate } from '@/lib/queries';
import type { AffiliateLink, Product } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { useCart } from '@/stores/cart';
import { useReferral } from '@/stores/referral';

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const ref = useSearchParams().get('ref');
  const names = useCategoryNames();
  const product = useQuery({ queryKey: ['product', id], queryFn: () => api<Product>(`/products/${id}`) });

  useTrackReferral(ref);

  if (product.isPending) return <Loading />;
  if (product.error) return <ErrorText error={product.error} />;
  const p = product.data;

  return (
    <>
      <Link href="/" className="text-sm font-semibold text-ink-3 hover:text-brand">← Back to shop</Link>
      <div className="mt-5 grid gap-10 md:grid-cols-2">
        <ProductImage product={p} className="aspect-square w-full rounded-[32px] shadow-soft" />
        <div>
          <Badge tone="brand">{names[p.categoryId] ?? p.categoryId}</Badge>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight md:text-5xl">{p.name}</h1>
          <div className="mt-4 font-display text-3xl font-bold text-brand tabular-nums">{money(p.price)}</div>
          {p.sellerName && (
            <Link href={`/shops/${p.sellerId}`} className="mt-4 inline-flex items-center gap-2.5 rounded-full border border-line bg-white py-1.5 pr-4 pl-1.5 text-sm shadow-soft hover:border-brand">
              <Avatar name={p.sellerName} tone="brand" size="sm" />
              <span className="text-ink-2">Sold by <span className="font-semibold text-ink">{p.sellerName}</span></span>
              <span className="font-semibold text-brand">Visit shop →</span>
            </Link>
          )}
          <p className="mt-5 text-[17px] leading-relaxed whitespace-pre-line text-ink-2">{p.description}</p>
          <p className="mt-4 text-sm font-semibold">
            {p.stock > 0 ? (
              <span className={p.stock <= 5 ? 'text-sun-ink' : 'text-olive'}>● {p.stock <= 5 ? `Only ${p.stock} left!` : `${p.stock} in stock`}</span>
            ) : (
              <span className="text-danger">● Sold out</span>
            )}
          </p>
          <AddToCart product={p} />
          <AffiliateLinkBox product={p} />
        </div>
      </div>
      <Related product={p} />
    </>
  );
}

/** Records a click for ?ref=CODE once per browser session and remembers the code for checkout. */
function useTrackReferral(ref: string | null) {
  const capture = useReferral((s) => s.capture);
  useEffect(() => {
    if (!ref) return;
    const key = `ac-click:${ref.toUpperCase()}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    api<{ code: string }>('/affiliate/clicks', { body: { code: ref } })
      .then((r) => capture(r.code))
      .catch(() => sessionStorage.removeItem(key)); // unknown or inactive link: ignore silently
  }, [ref, capture]);
}

function AddToCart({ product }: { product: Product }) {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const add = useCart((s) => s.add);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(0);

  if (!hydrated || user?.role === 'ADMIN') return null;
  if (user && user.id === product.sellerId) {
    return <p className="mt-7 rounded-2xl bg-peach px-4 py-3 text-sm text-ink-2">This is your own product — buyers see an “Add to bag” button here.</p>;
  }
  if (product.stock === 0) return null;

  return (
    <div className="mt-7">
      <div className="flex flex-wrap items-center gap-3">
        <Stepper value={qty} max={product.stock} onChange={setQty} />
        <Button
          size="lg"
          className="flex-1"
          onClick={() => {
            add({ productId: product.id, name: product.name, price: product.price, stock: product.stock, sellerId: product.sellerId, imageUrl: product.imageUrl }, qty);
            setAdded(qty);
          }}
        >
          Add to bag · {money(product.price * qty)}
        </Button>
      </div>
      {added > 0 && (
        <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-3xl bg-olive-soft px-5 py-4 ring-1 ring-olive-line">
          <span className="flex size-8 items-center justify-center rounded-full bg-olive text-white"><CheckIcon /></span>
          <span className="flex-1 font-semibold text-olive">Added {added} to your bag!</span>
          <ButtonLink href="/cart" variant="secondary">View bag</ButtonLink>
          <ButtonLink href="/cart">Check out</ButtonLink>
        </div>
      )}
    </div>
  );
}

/** Approved affiliates can generate (or reuse) their referral link for this product. */
function AffiliateLinkBox({ product }: { product: Product }) {
  const affiliate = useMyAffiliate();
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const create = useMutation({
    mutationFn: () => api<AffiliateLink>('/affiliate/me/links', { body: { productId: product.id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['affiliate', 'links'] }),
  });

  if (affiliate.data?.status !== 'APPROVED') return null;
  const url = create.data ? affiliateUrl(product.id, create.data.code) : null;
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  return (
    <div className="mt-8 rounded-3xl bg-sun-soft p-6 ring-1 ring-sun/40">
      <div className="font-display text-xl font-bold">Share &amp; earn ✦</div>
      <p className="mt-1 text-sm text-ink-2">Anyone who buys within 30 days of clicking your link earns you a commission.</p>
      {url ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Input readOnly value={url} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 font-mono text-xs" />
          <Button
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            }}
          >
            {copied ? 'Copied!' : 'Copy'}
          </Button>
          {canShare && (
            <Button variant="secondary" onClick={() => navigator.share({ title: product.name, url }).catch(() => {})}>Share</Button>
          )}
        </div>
      ) : (
        <Button className="mt-4" onClick={() => create.mutate()} disabled={create.isPending}>
          {create.isPending ? 'Creating…' : 'Get my link'}
        </Button>
      )}
      {create.error && <p className="mt-2 text-sm text-danger">{errorMessage(create.error)}</p>}
    </div>
  );
}

function Related({ product }: { product: Product }) {
  const names = useCategoryNames();
  const related = useQuery({
    queryKey: ['products', product.categoryId, ''],
    queryFn: () => api<Product[]>(`/products?categoryId=${product.categoryId}`),
  });
  const items = (related.data ?? []).filter((p) => p.id !== product.id).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section className="mt-16">
      <SectionTitle>You may also like</SectionTitle>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} product={p} categoryName={names[p.categoryId]} />)}
      </div>
    </section>
  );
}
