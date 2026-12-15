'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, Button, Card, ErrorText, Field, Input, Loading, PageHeader, Table, Td, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { money, pct } from '@/lib/format';
import { useCategories } from '@/lib/queries';
import type { FeeSettings, GpRateTable } from '@/lib/types';
import { firstError, hasAtMostDecimals, isBlank, useFormValidation } from '@/lib/validation';

const MAX_PERCENT = 50; // MAX_COMMISSION_BPS / 100 in the API (assertBps)
const rateError = (v: string) =>
  firstError(
    isBlank(v) && 'Enter a rate',
    !hasAtMostDecimals(v, 2) && 'Use a number with up to 2 decimals',
    Number(v) > MAX_PERCENT && `Rate must be ${MAX_PERCENT}% or less`,
  );

const toBps = (percent: string) => Math.round(Number(percent) * 100);
const toPercent = (bps: number) => String(bps / 100);
/** The GP on a ฿1,000 sale at this rate (100,000 satang). */
const example = (bps: number) => money(Math.round((100_000 * bps) / 10_000));

export default function AdminGpRatesPage() {
  const rates = useQuery({ queryKey: ['admin', 'gp-rates'], queryFn: () => api<GpRateTable>('/admin/gp-rates') });
  const fees = useQuery({ queryKey: ['admin', 'fee-settings'], queryFn: () => api<FeeSettings>('/admin/fee-settings') });
  const categories = useCategories();

  if (rates.isPending || fees.isPending || categories.isPending) return <Loading />;
  if (rates.error || fees.error) return <ErrorText error={rates.error ?? fees.error} />;
  return (
    <>
      <PageHeader
        title="Platform fees"
        description="What the platform keeps from each sale, like Shopee: a commission fee (GP) on each item by category, a transaction fee on the order total, a flat fee per order, and VAT on those fees. Each order keeps the fees in force when it was placed."
      />
      <p className="mb-8 max-w-3xl rounded-2xl bg-olive-soft px-5 py-3 text-sm text-olive ring-1 ring-olive-line">
        ✿ Affiliate commission is set by each seller in their own campaigns, per product, and paid by the seller.
      </p>
      <div className="mb-8 grid gap-5 lg:grid-cols-2">
      <FeeSettingsCard key={JSON.stringify(fees.data)} settings={fees.data} />
      <Card>
        <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Default GP (commission fee)</div>
        <div className="mt-3">
          <RateEditor key={rates.data.defaultBps} bps={rates.data.defaultBps} path="/admin/gp-rates/default" />
        </div>
        <p className="mt-3 text-sm text-ink-2">GP on a ฿1,000 sale: <span className="font-semibold text-ink">{example(rates.data.defaultBps)}</span>. Categories below can set their own.</p>
        <Example gpBps={rates.data.defaultBps} fees={fees.data} />
      </Card>
      </div>
      <Table head={['Category', 'GP in use', 'GP on a ฿1,000 sale', 'Override']}>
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
              <Td><RateEditor key={`${c.id}-${override}`} bps={override} path={`/admin/gp-rates/categories/${c.id}`} allowClear /></Td>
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'gp-rates'] }),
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
        <Input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="–" aria-invalid={!!error} className={cx('w-28 py-2 pr-8', error && '!border-danger')} aria-label="GP in percent" />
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

/** Seller's fees on one ฿1,000 order at the default GP, worked out the same way as the API (rounded down). */
function Example({ gpBps, fees }: { gpBps: number; fees: FeeSettings }) {
  const total = 100_000;
  const gp = Math.floor((total * gpBps) / 10_000);
  const payment = Math.floor((total * fees.paymentFeeBps) / 10_000);
  const vat = Math.floor(((gp + payment + fees.orderFee) * fees.vatBps) / 10_000);
  const all = gp + payment + fees.orderFee + vat;
  return (
    <p className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm text-ink-2">
      A ฿1,000 order pays {money(gp)} GP + {money(payment)} transaction fee + {money(fees.orderFee)} order fee + {money(vat)} VAT
      = <span className="font-semibold text-ink">{money(all)}</span> ({pct(Math.round((all * 10_000) / total))}). The seller receives <span className="font-semibold text-ink">{money(total - all)}</span>, before any affiliate commission.
    </p>
  );
}

type FeeFields = { paymentFee: string; orderFee: string; vat: string };
const percentError = (v: string) => firstError(
  isBlank(v) && 'Enter a rate',
  !hasAtMostDecimals(v, 2) && 'Use a number with up to 2 decimals',
  Number(v) > MAX_PERCENT && `Must be ${MAX_PERCENT}% or less`,
);
const validateFees = (f: FeeFields) => ({
  paymentFee: percentError(f.paymentFee),
  vat: percentError(f.vat),
  orderFee: firstError(
    isBlank(f.orderFee) && 'Enter an amount (0 for none)',
    !hasAtMostDecimals(f.orderFee, 2) && 'Use a number with up to 2 decimals',
    Number(f.orderFee) > 100 && 'Must be ฿100 or less',
  ),
});

function FeeSettingsCard({ settings }: { settings: FeeSettings }) {
  const qc = useQueryClient();
  const initial: FeeFields = { paymentFee: toPercent(settings.paymentFeeBps), orderFee: String(settings.orderFee / 100), vat: toPercent(settings.vatBps) };
  const [f, setF] = useState(initial);
  const v = useFormValidation(f, validateFees);
  const save = useMutation({
    mutationFn: () => api<FeeSettings>('/admin/fee-settings', {
      method: 'PUT',
      body: { paymentFeeBps: toBps(f.paymentFee), orderFee: Math.round(Number(f.orderFee) * 100), vatBps: toBps(f.vat) },
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'fee-settings'] }),
  });
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const input = (k: keyof FeeFields, unit: string, label: string, hint: string) => (
    <Field label={label} hint={hint} error={v.errors[k]}>
      <div className="relative">
        <Input name={k} inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!v.errors[k]} className={cx('pr-10', v.errors[k] && '!border-danger')} />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-ink-3">{unit}</span>
      </div>
    </Field>
  );
  return (
    <Card>
      <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Per-order fees</div>
      <form noValidate className="mt-3 space-y-4" onSubmit={(e) => { e.preventDefault(); if (v.check(e)) save.mutate(); }}>
        <div className="grid gap-4 sm:grid-cols-3">
          {input('paymentFee', '%', 'Transaction fee', 'of the order total')}
          {input('orderFee', '฿', 'Fee per order', 'flat, every order')}
          {input('vat', '%', 'VAT', 'on GP + fees')}
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" variant="secondary" disabled={!dirty || save.isPending}>Save fees</Button>
          <ErrorText error={save.error} />
        </div>
      </form>
    </Card>
  );
}
