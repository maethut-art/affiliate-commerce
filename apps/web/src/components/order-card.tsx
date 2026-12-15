import type { ReactNode } from 'react';
import { date, money, shortId } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Badge, ProgressSteps, StatusBadge } from './ui';

const DONE: Record<Order['status'], number> = { PAID: 1, SHIPPED: 2, COMPLETED: 3, CANCELLED: 0 };

/** `breakdown` goes under the total, e.g. the seller's fees and payout. */
export function OrderCard({ order, actions, note, header, breakdown }: { order: Order; actions?: ReactNode; note?: ReactNode; header?: ReactNode; breakdown?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-soft">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-[15px] font-semibold">#{shortId(order.id)}</span>
        {header}
        <span className="text-sm text-ink-3">· {date(order.createdAt)}</span>
        {order.refCode && <Badge tone="brand">via {order.refCode}</Badge>}
        <span className="ml-auto"><StatusBadge status={order.status} /></span>
      </div>
      <ul className="mt-4 space-y-2">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-baseline justify-between gap-4">
            <span className="text-[17px] font-semibold">{i.name} <span className="text-sm font-normal text-ink-3">× {i.quantity}</span></span>
            <span className="font-display text-lg font-bold tabular-nums">{money(i.unitPrice * i.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.status !== 'CANCELLED' && (
        <div className="mt-5 overflow-x-auto rounded-2xl bg-cream px-5 py-4">
          <ProgressSteps steps={['Paid', 'Shipped', 'Received']} done={DONE[order.status]} />
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <span className="font-display text-lg font-bold tabular-nums">Total {money(order.total)}</span>
        {note && <span className="text-sm text-ink-2">{note}</span>}
        <div className="ml-auto flex flex-wrap gap-2">{actions}</div>
      </div>
      {breakdown}
    </div>
  );
}
