'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, Button, Card, ErrorText, Input, Loading, PageHeader, Table, Td, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { money, pct } from '@/lib/format';
import { useCategories } from '@/lib/queries';
import type { RateTable } from '@/lib/types';
import { firstError, hasAtMostDecimals, isBlank } from '@/lib/validation';

const MAX_PERCENT = 50; // MAX_COMMISSION_BPS / 100 in the API
const rateError = (v: string) =>
  firstError(
    isBlank(v) && 'Enter a rate',
    !hasAtMostDecimals(v, 2) && 'Use a number with up to 2 decimals',
    Number(v) > MAX_PERCENT && `Rate must be ${MAX_PERCENT}% or less`,
  );

const toBps = (percent: string) => Math.round(Number(percent) * 100);
const toPercent = (bps: number) => String(bps / 100);
/** What a ฿1,000 item earns at this rate (100,000 satang). */
const example = (bps: number) => money(Math.round((100_000 * bps) / 10_000));

export default function AdminRatesPage() {
  const rates = useQuery({ queryKey: ['admin', 'rates'], queryFn: () => api<RateTable>('/admin/commission-rates') });
  const categories = useCategories();

  if (rates.isPending || categories.isPending) return <Loading />;
  if (rates.error) return <ErrorText error={rates.error} />;
  return (
    <>
      <PageHeader
        title="Commission rates"
        description="The platform pays affiliates a share of each item’s price. A category rate overrides the default. Changes apply to new orders only."
      />
      <Card className="mb-8 max-w-xl">
        <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Default rate</div>
        <div className="mt-3">
          <RateEditor key={rates.data.defaultBps} bps={rates.data.defaultBps} path="/admin/commission-rates/default" />
        </div>
        <p className="mt-3 text-sm text-ink-2">A ฿1,000 item earns <span className="font-semibold text-ink">{example(rates.data.defaultBps)}</span>.</p>
      </Card>
      <Table head={['Category', 'Rate in use', 'A ฿1,000 item earns', 'Override']}>
        {(categories.data ?? []).map((c) => {
          const override = rates.data.byCategory[c.id];
          const inUse = override ?? rates.data.defaultBps;
          return (
            <tr key={c.id}>
              <Td className="font-semibold">{c.name}</Td>
              <Td>
                <span className="font-display text-lg font-bold tabular-nums">{pct(inUse)}</span>
                {override === undefined && <span className="ml-2"><Badge>default</Badge></span>}
              </Td>
              <Td className="tabular-nums">{example(inUse)}</Td>
              <Td><RateEditor key={`${c.id}-${override}`} bps={override} path={`/admin/commission-rates/categories/${c.id}`} allowClear /></Td>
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
  const [tried, setTried] = useState(false);
  const dirty = value !== (bps === undefined ? '' : toPercent(bps));
  const error = tried ? rateError(value) : undefined;
  return (
    <form
      noValidate
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!rateError(value)) save.mutate(toBps(value));
      }}
    >
      <div className="relative">
        <Input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="–" aria-invalid={!!error} className={cx('w-28 py-2 pr-8', error && '!border-danger')} aria-label="Rate in percent" />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-ink-3">%</span>
      </div>
      <Button type="submit" variant="secondary" disabled={!dirty || save.isPending}>Save</Button>
      {allowClear && bps !== undefined && (
        <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => save.mutate(null)}>Use default</Button>
      )}
      {(error ?? save.error) && <span className="w-full text-xs font-semibold text-danger">{error ?? save.error?.message}</span>}
    </form>
  );
}
