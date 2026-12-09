'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ProductImage } from '@/components/product-card';
import { Button, ButtonLink, Card, Empty, ErrorText, Loading, PageHeader, Stepper } from '@/components/ui';
import { useHydrated } from '@/hooks/use-hydrated';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { Order } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { type CartLine, useCart } from '@/stores/cart';
import { useReferral } from '@/stores/referral';

export default function CartPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const { lines, setQuantity, remove, clear } = useCart();
  const refCode = useReferral((s) => s.code);

  const checkout = useMutation({
    mutationFn: () =>
      api<Order[]>('/orders/checkout', {
        body: {
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
          refCode: useReferral.getState().active() ?? undefined,
        },
      }),
    onSuccess: (orders) => {
      clear();
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      router.push(`/orders/placed?ids=${orders.map((o) => o.id).join(',')}`);
    },
  });

  if (!hydrated) return <Loading />;

  if (lines.length === 0) {
    return (
      <>
        <PageHeader title="Your bag" />
        <div className="mx-auto max-w-md">
          <Empty image="/illustrations/buyer.jpg">
            <p className="font-display text-2xl font-bold text-ink">Your bag is empty</p>
            <p className="mt-1">Let’s find something lovely.</p>
            <ButtonLink href="/" size="lg" className="mt-5">Browse the shop</ButtonLink>
          </Empty>
        </div>
      </>
    );
  }

  // Each seller ships separately, so checkout creates one order per seller.
  const groups = Object.values(
    lines.reduce<Record<string, CartLine[]>>((acc, l) => {
      (acc[l.sellerId ?? 'unknown'] ??= []).push(l);
      return acc;
    }, {}),
  );
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);

  return (
    <>
      <PageHeader title="Your bag" description={`${count} item${count === 1 ? '' : 's'}${groups.length > 1 ? ` from ${groups.length} sellers — they’ll arrive as separate orders` : ''}.`} />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {groups.map((g, i) => (
            <Card key={g[0].sellerId ?? i} className="p-0">
              {groups.length > 1 && (
                <div className="border-b border-line px-6 py-3 text-xs font-semibold tracking-wide text-ink-3 uppercase">Order {i + 1} of {groups.length}</div>
              )}
              <ul className="divide-y divide-line">
                {g.map((l) => (
                  <li key={l.productId} className="flex flex-wrap items-center gap-4 px-6 py-5">
                    <Link href={`/products/${l.productId}`}>
                      <ProductImage product={{ name: l.name, imageUrl: l.imageUrl ?? null }} className="size-20 rounded-2xl" />
                    </Link>
                    <div className="min-w-40 flex-1">
                      <Link href={`/products/${l.productId}`} className="text-[17px] font-semibold hover:text-brand">{l.name}</Link>
                      <div className="text-sm text-ink-3">{money(l.price)} each</div>
                    </div>
                    <Stepper size="md" value={l.quantity} max={l.stock} onChange={(n) => setQuantity(l.productId, n)} />
                    <span className="w-28 text-right font-display text-lg font-bold tabular-nums">{money(l.price * l.quantity)}</span>
                    <button
                      onClick={() => remove(l.productId)}
                      aria-label={`Remove ${l.name}`}
                      className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-danger-soft hover:text-danger"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <Card className="h-fit space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-bold">Summary</h2>
          <dl className="space-y-2 text-[15px]">
            <div className="flex justify-between"><dt className="text-ink-2">Items ({count})</dt><dd className="tabular-nums">{money(total)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="font-semibold text-olive">Free</dd></div>
            <div className="flex justify-between border-t border-line pt-3 font-display text-2xl font-bold">
              <dt>Total</dt>
              <dd className="tabular-nums">{money(total)}</dd>
            </div>
          </dl>
          {refCode && (
            <p className="rounded-2xl bg-sun-soft px-4 py-3 text-sm text-sun-ink">
              ✦ Thanks for shopping via <span className="font-mono font-semibold">{refCode}</span> — you’re supporting a creator.
            </p>
          )}
          <ErrorText error={checkout.error} />
          {user ? (
            <Button size="lg" className="w-full" onClick={() => checkout.mutate()} disabled={checkout.isPending}>
              {checkout.isPending ? 'Placing order…' : `Place order · ${money(total)}`}
            </Button>
          ) : (
            <ButtonLink href="/login?next=/cart" size="lg" className="w-full">Log in to check out</ButtonLink>
          )}
          <p className="text-center text-xs text-ink-3">Demo store: payment is simulated and orders are marked paid right away.</p>
        </Card>
      </div>
    </>
  );
}
