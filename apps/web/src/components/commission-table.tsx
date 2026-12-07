import type { ReactNode } from 'react';
import { date, money, pct, shortId } from '@/lib/format';
import type { Commission } from '@/lib/types';
import { StatusBadge, Table, Td } from './ui';

export function CommissionTable({ rows, showAffiliate, actions }: { rows: Commission[]; showAffiliate?: boolean; actions?: (c: Commission) => ReactNode }) {
  return (
    <Table head={['Date', 'Order', ...(showAffiliate ? ['Affiliate'] : []), 'Items (base × rate)', 'Commission', 'Status', ...(actions ? [''] : [])]}>
      {rows.map((c) => (
        <tr key={c.id}>
          <Td className="whitespace-nowrap text-stone-500">{date(c.createdAt)}</Td>
          <Td>
            <div className="font-mono text-xs font-semibold">#{shortId(c.orderId)}</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
              order <StatusBadge status={c.orderStatus} />
            </div>
            <div className="mt-1 text-xs text-stone-500 tabular-nums">{money(c.orderTotal)}</div>
          </Td>
          {showAffiliate && <Td className="font-medium">{c.affiliateName}</Td>}
          <Td>
            <ul className="space-y-0.5 text-xs text-stone-600">
              {c.items.map((i) => (
                <li key={i.productId} className="tabular-nums">
                  {i.productName}: {money(i.baseAmount)} × {pct(i.rateBps)} = <span className="font-medium text-stone-800">{money(i.amount)}</span>
                </li>
              ))}
            </ul>
          </Td>
          <Td className="font-semibold whitespace-nowrap tabular-nums">{money(c.amount)}</Td>
          <Td>
            <StatusBadge status={c.status} />
            {c.reviewNote && <div className="mt-1 max-w-48 text-xs text-stone-500">{c.reviewNote}</div>}
          </Td>
          {actions && <Td className="whitespace-nowrap">{actions(c)}</Td>}
        </tr>
      ))}
    </Table>
  );
}
