'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { OrderCard } from '@/components/order-card';
import { RequireRole } from '@/components/require-role';
import { Button, Empty, ErrorText, Loading, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';

export default function OrdersPage() {
  return (
    <RequireRole roles={['BUYER', 'SELLER']}>
      <PageHeader title="My orders" description="Confirm receipt once your order arrives. The affiliate's commission can only be approved after that." />
      <OrderList />
    </RequireRole>
  );
}

function OrderList() {
  const qc = useQueryClient();
  const orders = useQuery({ queryKey: ['orders', 'mine'], queryFn: () => api<Order[]>('/orders/mine') });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'cancel' | 'complete' }) => api<Order>(`/orders/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  if (orders.isPending) return <Loading />;
  if (orders.error) return <ErrorText error={orders.error} />;
  if (orders.data.length === 0) return <Empty>No orders yet.</Empty>;
  return (
    <div className="space-y-4">
      <ErrorText error={act.error} />
      {orders.data.map((o) => (
        <OrderCard
          key={o.id}
          order={o}
          actions={
            <>
              {o.status === 'PAID' && (
                <Button variant="danger" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: 'cancel' })}>Cancel order</Button>
              )}
              {o.status === 'SHIPPED' && (
                <Button disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: 'complete' })}>Confirm received</Button>
              )}
            </>
          }
        />
      ))}
    </div>
  );
}
