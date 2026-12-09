import type { ReactNode } from 'react';
import { date, money, pct, shortId } from '@/lib/format';
import type { Commission } from '@/lib/types';
import { StatusBadge, Table, Td } from './ui';

/** Amount and status first; the per-item calculation is tucked into an expandable row. */
export function CommissionTable({ rows, showAffiliate, actions }: { rows: Commission[]; showAffiliate?: boolean; actions?: (c: Commission) => ReactNode }) {
  return (
    <Table head={['Date', 'Order', ...(showAffiliate ? ['Affiliate'] : []), 'Items', 'Commission', 'Status', ...(actions ? [''] : [])]}>
      {rows.map((c) => (
        <tr key={c.id}>
          <Td className="whitespace-nowrap text-ink-3">{date(c.createdAt)}</Td>
          <Td>
            <div className="font-mono text-sm font-semibold">#{shortId(c.orderId)}</div>
            <div className="mt-1.5"><StatusBadge status={c.orderStatus} /></div>
          </Td>
          {showAffiliate && <Td className="font-semibold">{c.affiliateName}</Td>}
          <Td>
            <div className="font-semibold">{c.items.map((i) => i.productName).join(', ')}</div>
            <details className="mt-1 text-sm text-ink-2">
              <summary className="cursor-pointer text-[13px] font-medium text-brand">How it’s calculated</summary>
              <ul className="mt-2 space-y-0.5 rounded-xl bg-cream px-3 py-2 font-mono text-xs">
                {c.items.map((i) => (
                  <li key={i.productId} className="tabular-nums">{money(i.baseAmount)} × {pct(i.rateBps)} = {money(i.amount)}</li>
                ))}
              </ul>
            </details>
          </Td>
          <Td className="font-display text-lg font-bold whitespace-nowrap tabular-nums">{money(c.amount)}</Td>
          <Td>
            <StatusBadge status={c.status} />
            {c.reviewNote && <div className="mt-1 max-w-48 text-xs text-ink-3">{c.reviewNote}</div>}
          </Td>
          {actions && <Td className="whitespace-nowrap">{actions(c)}</Td>}
        </tr>
      ))}
    </Table>
  );
}
