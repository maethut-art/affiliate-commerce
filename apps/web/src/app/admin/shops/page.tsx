'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import { Avatar, Empty, ErrorText, Input, Loading, PageHeader, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { date, money } from '@/lib/format';
import type { ShopListItem } from '@/lib/types';

/** Every seller's shop with its products, units sold and money. Money leaves out cancelled orders. */
export default function AdminShopsPage() {
  const list = useQuery({ queryKey: ['admin', 'shops'], queryFn: () => api<ShopListItem[]>('/admin/shops') });
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim().toLowerCase());
  const shown = (list.data ?? []).filter((s) => `${s.name} ${s.email}`.toLowerCase().includes(q));

  return (
    <>
      <PageHeader
        title="Shops"
        description="Every seller on the platform. Open a shop to see all its products, orders and money."
        actions={<div className="w-64"><Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search shops" aria-label="Search shops" /></div>}
      />
      {list.isPending ? <Loading /> : list.error ? <ErrorText error={list.error} /> : shown.length === 0 ? (
        <Empty>{list.data.length === 0 ? 'No shops yet.' : 'No shops match.'}</Empty>
      ) : (
        <Table head={['Shop', 'Products', 'Sold', 'Sales', 'Seller receives', 'Joined']}>
          {shown.map((s) => (
            <tr key={s.id}>
              <Td>
                <Link href={`/shops/${s.id}`} className="group flex items-center gap-3">
                  <Avatar name={s.name} tone="brand" />
                  <div>
                    <div className="font-semibold group-hover:text-brand">{s.name} →</div>
                    <div className="text-sm text-ink-3">{s.email}</div>
                  </div>
                </Link>
              </Td>
              <Td className="tabular-nums">
                {s.liveProducts}
                {s.products > s.liveProducts && <span className="text-sm text-ink-3"> + {s.products - s.liveProducts} hidden</span>}
              </Td>
              <Td className="tabular-nums">{s.sold.toLocaleString()}</Td>
              <Td className="tabular-nums">{money(s.sales)}</Td>
              <Td className="font-semibold tabular-nums">{money(s.sellerReceives)}</Td>
              <Td className="whitespace-nowrap text-ink-3">{date(s.joinedAt)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
