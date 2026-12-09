'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { ButtonLink, Card, CheckIcon, ErrorText, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { money, shortId } from '@/lib/format';
import type { Order } from '@/lib/types';

export function OrderPlaced() {
  const ids = (useSearchParams().get('ids') ?? '').split(',').filter(Boolean);
  const orders = useQuery({ queryKey: ['orders', 'mine'], queryFn: () => api<Order[]>('/orders/mine') });
  const placed = (orders.data ?? []).filter((o) => ids.includes(o.id));
  const total = placed.reduce((s, o) => s + o.total, 0);

  return (
    <div className="mx-auto max-w-xl text-center">
      <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-olive text-white shadow-pop">
        <CheckIcon className="size-10" />
      </span>
      <h1 className="mt-6 font-display text-5xl font-extrabold tracking-tight">Yay, order placed!</h1>
      <p className="mt-3 text-[17px] text-ink-2">
        {placed.length > 1 ? `Your items come from ${placed.length} sellers, so they’ll ship as ${placed.length} parcels.` : 'The seller has been told and will pack it soon.'}
      </p>

      <Card className="mt-8 text-left">
        {orders.isPending ? <Loading /> : orders.error ? <ErrorText error={orders.error} /> : (
          <ul className="divide-y divide-line">
            {placed.map((o) => (
              <li key={o.id} className="flex items-baseline justify-between gap-4 py-3">
                <span>
                  <span className="font-mono text-sm font-semibold">#{shortId(o.id)}</span>
                  <span className="ml-2 text-sm text-ink-2">{o.items.map((i) => i.name).join(', ')}</span>
                </span>
                <span className="font-display text-lg font-bold tabular-nums">{money(o.total)}</span>
              </li>
            ))}
            <li className="flex justify-between pt-4 font-display text-2xl font-bold">
              <span>Paid</span>
              <span className="tabular-nums">{money(total)}</span>
            </li>
          </ul>
        )}
      </Card>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/orders" size="lg">Track my orders</ButtonLink>
        <ButtonLink href="/" size="lg" variant="secondary">Keep shopping</ButtonLink>
      </div>
    </div>
  );
}
