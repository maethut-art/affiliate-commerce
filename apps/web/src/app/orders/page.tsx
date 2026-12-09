'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmAction } from '@/components/note-action';
import { OrderCard } from '@/components/order-card';
import { RequireRole } from '@/components/require-role';
import { Button, ButtonLink, Empty, ErrorText, Loading, PageHeader, Tabs } from '@/components/ui';
import { api } from '@/lib/api';
import type { Order, OrderStatus } from '@/lib/types';

const TABS: { value: '' | OrderStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'PAID', label: 'To ship' },
  { value: 'SHIPPED', label: 'On the way' },
  { value: 'COMPLETED', label: 'Done' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function OrdersPage() {
  return (
    <RequireRole roles={['BUYER', 'SELLER']}>
      <PageHeader title="My orders" description="Tap “I got it!” when a parcel arrives — that also lets the creator who referred you get paid." />
      <OrderList />
    </RequireRole>
  );
}

function OrderList() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'' | OrderStatus>('');
  const orders = useQuery({ queryKey: ['orders', 'mine'], queryFn: () => api<Order[]>('/orders/mine') });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'cancel' | 'complete' }) => api<Order>(`/orders/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  if (orders.isPending) return <Loading />;
  if (orders.error) return <ErrorText error={orders.error} />;
  if (orders.data.length === 0) {
    return (
      <div className="mx-auto max-w-md">
        <Empty image="/illustrations/buyer.jpg">
          <p className="font-display text-2xl font-bold text-ink">No orders yet</p>
          <ButtonLink href="/" size="lg" className="mt-5">Start shopping</ButtonLink>
        </Empty>
      </div>
    );
  }

  const shown = tab ? orders.data.filter((o) => o.status === tab) : orders.data;
  return (
    <>
      <Tabs value={tab} onChange={setTab} items={TABS.map((t) => ({ ...t, count: t.value ? orders.data.filter((o) => o.status === t.value).length : orders.data.length }))} />
      <ErrorText error={act.error} />
      {shown.length === 0 ? (
        <Empty>No orders in this list.</Empty>
      ) : (
        <div className="space-y-5">
          {shown.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              note={o.status === 'PAID' ? 'The seller is packing it.' : o.status === 'SHIPPED' ? 'Arrived? Let us know!' : undefined}
              actions={
                <>
                  {o.status === 'PAID' && (
                    <ConfirmAction
                      label="Cancel order"
                      title="Cancel this order?"
                      description="You’ll get a full refund. This can’t be undone."
                      confirmLabel="Yes, cancel it"
                      disabled={act.isPending}
                      onConfirm={() => act.mutate({ id: o.id, action: 'cancel' })}
                    />
                  )}
                  {o.status === 'SHIPPED' && (
                    <Button size="lg" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: 'complete' })}>I got it!</Button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
