'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ProductImage } from '@/components/product-card';
import { Button, Card, ErrorText, Input, Loading } from '@/components/ui';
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
    <div className="grid gap-8 md:grid-cols-2">
      <ProductImage product={p} className="aspect-square w-full rounded-lg border border-stone-200" />
      <div>
        <Link href="/" className="text-sm text-stone-500 hover:text-stone-800">← Back to shop</Link>
        <div className="mt-4 text-sm text-stone-500">{names[p.categoryId] ?? p.categoryId}</div>
        <h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1>
        <div className="mt-3 text-2xl font-semibold tabular-nums">{money(p.price)}</div>
        <p className="mt-4 whitespace-pre-line text-stone-700">{p.description}</p>
        <p className="mt-2 text-sm text-stone-500">{p.stock > 0 ? `${p.stock} in stock` : 'Sold out'}</p>
        <AddToCart product={p} />
        <AffiliateLinkBox productId={p.id} />
      </div>
    </div>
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
  const [added, setAdded] = useState(false);

  if (!hydrated || user?.role === 'ADMIN') return null;
  if (user && user.id === product.sellerId) return <p className="mt-6 text-sm text-stone-500">This is your product.</p>;
  return (
    <div className="mt-6 flex items-center gap-2">
      <Input type="number" min={1} max={product.stock} value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} className="w-20" />
      <Button
        disabled={product.stock === 0}
        onClick={() => {
          add({ productId: product.id, name: product.name, price: product.price, stock: product.stock }, qty);
          setAdded(true);
        }}
      >
        Add to cart
      </Button>
      {added && <Link href="/cart" className="text-sm font-medium text-emerald-700 hover:underline">View cart →</Link>}
    </div>
  );
}

/** Approved affiliates can generate (or reuse) their referral link for this product. */
function AffiliateLinkBox({ productId }: { productId: string }) {
  const affiliate = useMyAffiliate();
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const create = useMutation({
    mutationFn: () => api<AffiliateLink>('/affiliate/me/links', { body: { productId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['affiliate', 'links'] }),
  });

  if (affiliate.data?.status !== 'APPROVED') return null;
  const url = create.data ? affiliateUrl(productId, create.data.code) : null;

  return (
    <Card className="mt-8 border-emerald-200 bg-emerald-50/50">
      <div className="text-sm font-medium text-emerald-900">Affiliate link</div>
      <p className="mt-1 text-sm text-stone-600">Share this link. You earn commission on orders placed within 30 days of a click.</p>
      {url ? (
        <div className="mt-3 flex gap-2">
          <Input readOnly value={url} onFocus={(e) => e.target.select()} className="font-mono text-xs" />
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      ) : (
        <Button className="mt-3" onClick={() => create.mutate()} disabled={create.isPending}>
          {create.isPending ? 'Creating…' : 'Get my link'}
        </Button>
      )}
      {create.error && <p className="mt-2 text-sm text-rose-700">{errorMessage(create.error)}</p>}
    </Card>
  );
}
