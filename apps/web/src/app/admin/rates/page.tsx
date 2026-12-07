'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Card, ErrorText, Input, Loading, PageHeader, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { pct } from '@/lib/format';
import { useCategories } from '@/lib/queries';
import type { RateTable } from '@/lib/types';

const toBps = (percent: string) => Math.round(Number(percent) * 100);
const toPercent = (bps: number) => String(bps / 100);

export default function AdminRatesPage() {
  const rates = useQuery({ queryKey: ['admin', 'rates'], queryFn: () => api<RateTable>('/admin/commission-rates') });
  const categories = useCategories();

  if (rates.isPending || categories.isPending) return <Loading />;
  if (rates.error) return <ErrorText error={rates.error} />;
  return (
    <>
      <PageHeader
        title="Commission rates"
        description="The platform pays affiliates a percentage of each item's price. A category rate overrides the default. Changes apply to new orders only; existing commissions keep the rate they were created with."
      />
      <Card className="mb-6 max-w-xl">
        <div className="mb-2 text-sm font-semibold">Default rate</div>
        <RateEditor key={rates.data.defaultBps} bps={rates.data.defaultBps} path="/admin/commission-rates/default" />
      </Card>
      <Table head={['Category', 'Rate in use', 'Override', '']}>
        {(categories.data ?? []).map((c) => {
          const override = rates.data.byCategory[c.id];
          return (
            <tr key={c.id}>
              <Td className="font-medium">{c.name}</Td>
              <Td className="tabular-nums">
                {pct(override ?? rates.data.defaultBps)}
                {override === undefined && <span className="ml-1 text-xs text-stone-500">(default)</span>}
              </Td>
              <Td><RateEditor key={`${c.id}-${override}`} bps={override} path={`/admin/commission-rates/categories/${c.id}`} allowClear /></Td>
              <Td />
            </tr>
          );
        })}
      </Table>
    </>
  );
}

function RateEditor({ bps, path, allowClear }: { bps?: number; path: string; allowClear?: boolean }) {
  const qc = useQueryClient();
  const [value, setValue] = useState(bps === undefined ? '' : toPercent(bps));
  const save = useMutation({
    mutationFn: (next: number | null) => api(path, { method: 'PUT', body: { bps: next } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'rates'] }),
  });
  const dirty = value !== (bps === undefined ? '' : toPercent(bps));
  return (
    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (value !== '') save.mutate(toBps(value)); }}>
      <div className="relative">
        <Input type="number" min={0} max={50} step={0.01} value={value} onChange={(e) => setValue(e.target.value)} placeholder="–" className="w-24 pr-7" />
        <span className="absolute top-2 right-3 text-sm text-stone-400">%</span>
      </div>
      <Button type="submit" variant="secondary" disabled={!dirty || value === '' || save.isPending}>Save</Button>
      {allowClear && bps !== undefined && (
        <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => save.mutate(null)}>Use default</Button>
      )}
      {save.error && <span className="text-xs text-rose-700">{save.error.message}</span>}
    </form>
  );
}
