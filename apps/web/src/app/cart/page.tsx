'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card, Empty, ErrorText, Input, Loading, PageHeader } from '@/components/ui';
import { useHydrated } from '@/hooks/use-hydrated';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { Order } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { useCart } from '@/stores/cart';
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
    onSuccess: () => {
      clear();
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      router.push('/orders');
    },
  });

  if (!hydrated) return <Loading />;
  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);

  return (
    <>
      <PageHeader title="Cart" />
      {lines.length === 0 ? (
        <Empty>
          Your cart is empty. <Link href="/" className="font-medium text-emerald-700 hover:underline">Browse products</Link>
        </Empty>
      ) : (
        <div className="grid gap-6 md:grid-cols-[1fr_320px]">
          <Card className="divide-y divide-stone-100 p-0">
            {lines.map((l) => (
              <div key={l.productId} className="flex items-center gap-4 px-5 py-4">
                <Link href={`/products/${l.productId}`} className="flex-1 font-medium hover:text-emerald-800">{l.name}</Link>
                <Input type="number" min={1} max={l.stock} value={l.quantity} onChange={(e) => setQuantity(l.productId, Number(e.target.value) || 1)} className="w-20" />
                <span className="w-28 text-right tabular-nums">{money(l.price * l.quantity)}</span>
                <Button variant="ghost" onClick={() => remove(l.productId)} aria-label={`Remove ${l.name}`}>✕</Button>
              </div>
            ))}
          </Card>
          <Card className="h-fit space-y-4">
            <div className="flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{money(total)}</span>
            </div>
            {refCode && (
              <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                Referred by affiliate link <span className="font-mono font-semibold">{refCode}</span>
              </p>
            )}
            <p className="text-xs text-stone-500">Payment is simulated: orders are marked paid at checkout. Items from different sellers become separate orders.</p>
            <ErrorText error={checkout.error} />
            {user ? (
              <Button className="w-full" onClick={() => checkout.mutate()} disabled={checkout.isPending}>
                {checkout.isPending ? 'Placing order…' : 'Place order'}
              </Button>
            ) : (
              <Link href="/login" className="block rounded-md bg-emerald-700 py-2 text-center text-sm font-medium text-white hover:bg-emerald-800">Log in to check out</Link>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
