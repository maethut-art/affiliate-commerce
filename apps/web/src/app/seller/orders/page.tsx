'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmAction } from '@/components/note-action';
import { OrderCard } from '@/components/order-card';
import { Button, Empty, ErrorText, Loading, PageHeader, Tabs } from '@/components/ui';
import { api } from '@/lib/api';
import type { Order, OrderStatus } from '@/lib/types';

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
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'ship' | 'cancel' }) => api<Order>(`/seller/orders/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  const all = orders.data ?? [];
  const shown = tab ? all.filter((o) => o.status === tab) : all;

  return (
    <>
      <PageHeader title="Orders" description="Pack and ship paid orders. The order is done once the buyer confirms it arrived." />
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
