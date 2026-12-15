'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmAction } from '@/components/note-action';
import { OrderCard } from '@/components/order-card';
import { Button, Empty, ErrorText, Loading, PageHeader, Tabs } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { Commission, Order, OrderStatus } from '@/lib/types';

const TABS: { value: '' | OrderStatus; label: string }[] = [
  { value: 'PAID', label: 'To ship' },
  { value: 'SHIPPED', label: 'On the way' },
  { value: 'COMPLETED', label: 'Done' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: '', label: 'All' },
];

export default function SellerOrdersPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'' | OrderStatus>('PAID');
  const orders = useQuery({ queryKey: ['orders', 'seller'], queryFn: () => api<Order[]>('/seller/orders') });
  const commissions = useQuery({ queryKey: ['seller', 'affiliate-commissions'], queryFn: () => api<Commission[]>('/seller/affiliate-commissions') });
  const commissionFor = new Map((commissions.data ?? []).map((c) => [c.orderId, c]));
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'ship' | 'cancel' }) => api<Order>(`/seller/orders/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['seller', 'affiliate-commissions'] });
    },
  });

  const all = orders.data ?? [];
  const shown = tab ? all.filter((o) => o.status === tab) : all;

  return (
    <>
      <PageHeader title="Orders" description="Pack and ship paid orders. The order is done once the buyer confirms it arrived. Each order shows the platform’s fees, any affiliate commission, and what you receive." />
      <Tabs value={tab} onChange={setTab} items={TABS.map((t) => ({ ...t, count: t.value ? all.filter((o) => o.status === t.value).length : all.length }))} />
      <ErrorText error={act.error} />
      {orders.isPending ? <Loading /> : orders.error ? <ErrorText error={orders.error} /> : shown.length === 0 ? (
        <Empty image={all.length === 0 ? '/illustrations/seller.jpg' : undefined}>{all.length === 0 ? 'No orders yet.' : tab === 'PAID' ? 'Nothing to ship — nice work!' : 'No orders in this list.'}</Empty>
      ) : (
        <div className="space-y-5">
          {shown.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              note={o.status === 'SHIPPED' ? 'Waiting for the buyer to confirm.' : undefined}
              breakdown={o.status !== 'CANCELLED' && <Payout order={o} commission={commissionFor.get(o.id)} />}
              actions={
                o.status === 'PAID' && (
                  <>
                    <ConfirmAction
                      label="Cancel"
                      title="Cancel this order?"
                      description="The buyer is refunded and the stock goes back on sale. This can’t be undone."
                      confirmLabel="Yes, cancel it"
                      disabled={act.isPending}
                      onConfirm={() => act.mutate({ id: o.id, action: 'cancel' })}
                    />
                    <Button size="lg" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: 'ship' })}>Mark shipped</Button>
                  </>
                )
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

/** All platform fees on an order, VAT included. */
const platformFees = (o: Order) => o.gpAmount + o.paymentFeeAmount + o.orderFeeAmount + o.vatAmount;

/** What the seller receives, Shopee-style: the total less the platform's fees (with VAT) and any affiliate commission. */
function Payout({ order: o, commission }: { order: Order; commission?: Commission }) {
  const affiliate = commission && commission.status !== 'REJECTED' ? commission.amount : 0;
  const rates = [...new Set(o.items.map((i) => i.gpBps / 100))];
  const lines: [string, number][] = [
    [`Commission fee (GP${rates.length === 1 ? ` ${rates[0]}%` : ''})`, o.gpAmount],
    [`Transaction fee (${o.paymentFeeBps / 100}% of total)`, o.paymentFeeAmount],
    ['Fee per order', o.orderFeeAmount],
    [`VAT ${o.vatBps / 100}% on platform fees`, o.vatAmount],
  ];
  return (
    <dl className="mt-4 grid gap-1.5 rounded-2xl bg-cream px-5 py-4 text-sm">
      {lines.filter(([, amount]) => amount > 0).map(([label, amount]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-ink-2">{label}</dt>
          <dd className="tabular-nums">−{money(amount)}</dd>
        </div>
      ))}
      {affiliate > 0 && (
        <div className="flex justify-between gap-4">
          <dt className="text-ink-2">Affiliate commission · {commission!.affiliateName}</dt>
          <dd className="tabular-nums">−{money(affiliate)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-4 border-t border-line pt-1.5 font-semibold">
        <dt>You receive</dt>
        <dd className="font-display text-base font-bold tabular-nums">{money(o.total - platformFees(o) - affiliate)}</dd>
      </div>
    </dl>
  );
}
