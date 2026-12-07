'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { OrderCard } from '@/components/order-card';
import { Button, Empty, ErrorText, Loading, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';

export default function SellerOrdersPage() {
  const qc = useQueryClient();
  const orders = useQuery({ queryKey: ['orders', 'seller'], queryFn: () => api<Order[]>('/seller/orders') });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'ship' | 'cancel' }) => api<Order>(`/seller/orders/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  return (
    <>
      <PageHeader title="Orders" description="Ship paid orders. The buyer confirms receipt, which completes the order." />
      <ErrorText error={act.error} />
      {orders.isPending ? <Loading /> : orders.error ? <ErrorText error={orders.error} /> : orders.data.length === 0 ? (
        <Empty>No orders yet.</Empty>
      ) : (
        <div className="space-y-4">
          {orders.data.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              actions={
                o.status === 'PAID' && (
                  <>
                    <Button variant="danger" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: 'cancel' })}>Cancel</Button>
                    <Button disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: 'ship' })}>Mark shipped</Button>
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
