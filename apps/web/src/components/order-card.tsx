import type { ReactNode } from 'react';
import { date, money, shortId } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Card, StatusBadge } from './ui';

export function OrderCard({ order, actions }: { order: Order; actions?: ReactNode }) {
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold">#{shortId(order.id)}</span>
          <StatusBadge status={order.status} />
          {order.refCode && <span className="text-xs text-stone-500">via <span className="font-mono">{order.refCode}</span></span>}
        </div>
        <span className="text-sm text-stone-500">{date(order.createdAt)}</span>
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between">
            <span>{i.name} × {i.quantity}</span>
            <span className="tabular-nums">{money(i.unitPrice * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <span className="font-semibold tabular-nums">Total {money(order.total)}</span>
        <div className="flex gap-2">{actions}</div>
      </div>
    </Card>
  );
}
