'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ConfirmAction } from '@/components/note-action';
import { ProductImage } from '@/components/product-card';
import { Badge, Button, Card, Empty, ErrorText, Field, Input, Loading, PageHeader, Stat, StatusBadge, Tabs, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { date, money, pct } from '@/lib/format';
import { previewOpen } from '@/lib/preview';
import type { Campaign, CampaignStatus, Commission, Product } from '@/lib/types';
import { firstError, hasAtMostDecimals, isBlank, useFormValidation } from '@/lib/validation';

/** Same limits as the API (apps/api/src/modules/campaigns/campaigns.rules.ts). */
const MIN_RATE = 1;
const MAX_RATE = 50;
const MAX_NAME = 80;
const DAY_MS = 24 * 60 * 60 * 1000;

const TABS: { value: '' | CampaignStatus; label: string }[] = [
  { value: 'RUNNING', label: 'Running' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'ENDED', label: 'Ended' },
  { value: '', label: 'All' },
];

/** What the affiliate earns on one sale at `bps`. */
const earns = (price: number, bps: number) => money(Math.floor((price * bps) / 10_000));

export default function SellerCampaignsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'' | CampaignStatus>('RUNNING');
  // A /process preview can ask for the empty campaign form to be open.
  const [editing, setEditing] = useState<Campaign | 'new' | null>(previewOpen === 'new-campaign' ? 'new' : null);
  const campaigns = useQuery({ queryKey: ['seller', 'campaigns'], queryFn: () => api<Campaign[]>('/seller/campaigns') });
  const commissions = useQuery({ queryKey: ['seller', 'affiliate-commissions'], queryFn: () => api<Commission[]>('/seller/affiliate-commissions') });
  const end = useMutation({
    mutationFn: (id: string) => api<Campaign>(`/seller/campaigns/${id}/end`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seller', 'campaigns'] }),
  });

  const all = campaigns.data ?? [];
  const shown = tab ? all.filter((c) => c.status === tab) : all;
  const running = all.filter((c) => c.status === 'RUNNING');
  const owed = commissions.data?.filter((c) => c.status !== 'REJECTED');

  return (
    <>
      <PageHeader
        title="Affiliate campaigns"
        description="Choose products and the commission creators earn on them. While a campaign runs, affiliates see it and promote your products — you pay the commission only on orders they bring in."
        actions={<Button size="lg" onClick={() => setEditing('new')}>+ New campaign</Button>}
      />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Running campaigns" value={campaigns.data ? running.length : '–'} />
        <Stat label="Products earning commission" value={campaigns.data ? new Set(running.flatMap((c) => c.products.map((p) => p.productId))).size : '–'} />
        <Stat
          label="Commission to affiliates"
          value={owed ? money(owed.reduce((s, c) => s + c.amount, 0)) : '–'}
          hint={owed ? `on ${owed.length} order${owed.length === 1 ? '' : 's'} affiliates brought in` : undefined}
        />
      </div>

      <Tabs value={tab} onChange={setTab} items={TABS.map((t) => ({ ...t, count: t.value ? all.filter((c) => c.status === t.value).length : all.length }))} />
      <ErrorText error={end.error} />
      {campaigns.isPending ? <Loading /> : campaigns.error ? <ErrorText error={campaigns.error} /> : shown.length === 0 ? (
        <Empty image={all.length === 0 ? '/illustrations/seller.jpg' : undefined}>
          {all.length === 0 ? (
            <>
              <p className="font-display text-xl font-bold text-ink">No campaigns yet</p>
              <p className="mt-1">Start one to get creators promoting your products.</p>
              <Button size="lg" className="mt-4" onClick={() => setEditing('new')}>Start your first campaign</Button>
            </>
          ) : 'No campaigns in this list.'}
        </Empty>
      ) : (
        <div className="space-y-5">
          {shown.map((c) => (
            <CampaignCard
              key={c.id}
              campaign={c}
              actions={c.status !== 'ENDED' && (
                <>
                  <Button variant="secondary" size="lg" onClick={() => setEditing(c)}>Edit</Button>
                  <ConfirmAction
                    label={c.status === 'RUNNING' ? 'End now' : 'Call off'}
                    title={c.status === 'RUNNING' ? `End “${c.name}” now?` : `Call off “${c.name}”?`}
                    description={c.status === 'RUNNING'
                      ? 'Orders placed from now on won’t earn affiliates a commission. Commissions on earlier orders are still paid. This can’t be undone.'
                      : 'The campaign won’t start. This can’t be undone.'}
                    confirmLabel={c.status === 'RUNNING' ? 'Yes, end it' : 'Yes, call it off'}
                    disabled={end.isPending}
                    onConfirm={() => end.mutate(c.id)}
                  />
                </>
              )}
            />
          ))}
        </div>
      )}

      {editing && (
        <CampaignDrawer
          key={editing === 'new' ? 'new' : editing.id}
          campaign={editing === 'new' ? null : editing}
          others={all.filter((c) => c.status !== 'ENDED' && (editing === 'new' || c.id !== editing.id))}
          onDone={() => setEditing(null)}
        />
      )}
    </>
  );
}

function CampaignCard({ campaign: c, actions }: { campaign: Campaign; actions?: React.ReactNode }) {
  return (
    <Card className={c.status === 'ENDED' ? 'opacity-70' : undefined}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-bold">{c.name}</h2>
        <StatusBadge status={c.status} />
        <span className="text-sm text-ink-3">{date(c.startsAt)} → {date(c.endsAt)}</span>
        <div className="ml-auto flex flex-wrap gap-2">{actions}</div>
      </div>
      <ul className="mt-5 divide-y divide-line rounded-2xl bg-cream px-5">
        {c.products.map((p) => (
          <li key={p.productId} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
            <span className="min-w-0 flex-1 font-semibold">{p.productName} <span className="text-sm font-normal text-ink-3">{money(p.productPrice)}</span></span>
            <span className="text-sm text-ink-2">affiliate earns {earns(p.productPrice, p.rateBps)} a sale</span>
            <span className="w-16 text-right font-display text-lg font-bold tabular-nums">{pct(p.rateBps)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ---------- create / edit ----------
/** <input type="datetime-local"> works in local time without a zone: "2026-12-15T09:30". */
const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

type Fields = { name: string; startsAt: string; endsAt: string; rates: Record<string, string> };

const validateCampaign = (f: Fields, names: Record<string, string>) => {
  const start = new Date(f.startsAt).getTime();
  const end = new Date(f.endsAt).getTime();
  const chosen = Object.entries(f.rates);
  const badRate = chosen.find(([, v]) => isBlank(v) || !hasAtMostDecimals(v, 2) || Number(v) < MIN_RATE || Number(v) > MAX_RATE);
  return {
    name: firstError(isBlank(f.name) && 'Enter a campaign name', f.name.trim().length > MAX_NAME && `Name must be ${MAX_NAME} characters or fewer`),
    startsAt: firstError(!f.startsAt && 'Choose when it starts'),
    endsAt: firstError(
      !f.endsAt && 'Choose when it ends',
      end <= start && 'The end must be after the start',
      end <= Date.now() && 'The end must be in the future',
      end - start > 366 * DAY_MS && 'A campaign can run for at most a year',
    ),
    rates: firstError(
      chosen.length === 0 && 'Choose at least one product',
      badRate && `Commission for “${names[badRate[0]]}” must be between ${MIN_RATE}% and ${MAX_RATE}%, with up to 2 decimals`,
    ),
  };
};

function CampaignDrawer({ campaign, others, onDone }: { campaign: Campaign | null; others: Campaign[]; onDone: () => void }) {
  const qc = useQueryClient();
  const products = useQuery({ queryKey: ['seller', 'products'], queryFn: () => api<Product[]>('/seller/products') });
  const [f, setF] = useState<Fields>(() => {
    if (campaign) {
      return {
        name: campaign.name,
        startsAt: toLocalInput(new Date(campaign.startsAt)),
        endsAt: toLocalInput(new Date(campaign.endsAt)),
        rates: Object.fromEntries(campaign.products.map((p) => [p.productId, String(p.rateBps / 100)])),
      };
    }
    const start = new Date();
    return { name: '', startsAt: toLocalInput(start), endsAt: toLocalInput(new Date(start.getTime() + 7 * DAY_MS)), rates: {} };
  });
  const list = products.data ?? [];
  const names = Object.fromEntries(list.map((p) => [p.id, p.name]));
  const v = useFormValidation(f, (values) => validateCampaign(values, names), {
    product_in_other_campaign: 'rates',
    not_your_product: 'rates',
    invalid_rate: 'rates',
    invalid_campaign_dates: 'endsAt',
  });
  const save = useMutation({
    onError: v.onServerError,
    mutationFn: () => {
      const body = {
        name: f.name.trim(),
        startsAt: new Date(f.startsAt).toISOString(),
        endsAt: new Date(f.endsAt).toISOString(),
        products: Object.entries(f.rates).map(([productId, rate]) => ({ productId, rateBps: Math.round(Number(rate) * 100) })),
      };
      return campaign ? api(`/seller/campaigns/${campaign.id}`, { method: 'PUT', body }) : api('/seller/campaigns', { body });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'campaigns'] });
      onDone();
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  const toggle = (id: string) => setF((prev) => {
    const rates = { ...prev.rates };
    if (id in rates) delete rates[id];
    else rates[id] = '10';
    return { ...prev, rates };
  });
  const setRate = (id: string, value: string) => setF((prev) => ({ ...prev, rates: { ...prev.rates, [id]: value } }));
  /** Other campaigns a product is already in, so the seller sees a clash before saving. */
  const alsoIn = (id: string) => others.filter((c) => c.products.some((p) => p.productId === id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close" className="absolute inset-0 bg-ink/45" onClick={onDone} />
      <aside role="dialog" aria-modal="true" aria-label={campaign ? 'Edit campaign' : 'New campaign'} className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-7 py-5">
          <h2 className="font-display text-2xl font-bold">{campaign ? 'Edit campaign' : 'New campaign'}</h2>
          <button onClick={onDone} aria-label="Close" className="flex size-9 items-center justify-center rounded-full hover:bg-peach">✕</button>
        </div>
        <form id="campaign-form" noValidate className="flex-1 space-y-5 overflow-y-auto px-7 py-6" onSubmit={(e) => { e.preventDefault(); if (v.check(e)) save.mutate(); }}>
          <Field label="Campaign name" error={v.errors.name} hint="Affiliates see this name, e.g. “Year-end Sale”.">
            <Input name="name" required maxLength={MAX_NAME} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts" error={v.errors.startsAt}>
              <Input name="startsAt" type="datetime-local" required value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} />
            </Field>
            <Field label="Ends" error={v.errors.endsAt}>
              <Input name="endsAt" type="datetime-local" required value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} />
            </Field>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold">Products and commission</legend>
            <p className="mt-1 text-sm text-ink-2">Tick the products to promote and set what affiliates earn on each ({MIN_RATE}–{MAX_RATE}% of the price). You pay this on orders affiliates bring in.</p>
            {/* Focus target for the products error */}
            <input name="rates" className="sr-only" readOnly tabIndex={-1} aria-hidden />
            {v.errors.rates && <p className="mt-2 text-sm font-semibold text-danger">{v.errors.rates}</p>}
            {products.isPending ? <Loading /> : products.error ? <ErrorText error={products.error} /> : list.length === 0 ? (
              <p className="mt-3 text-sm text-ink-3">Add products to your shop first.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">
                {list.map((p) => {
                  const on = p.id in f.rates;
                  const rate = f.rates[p.id] ?? '';
                  const bps = Math.round(Number(rate) * 100);
                  const clash = alsoIn(p.id);
                  return (
                    <li key={p.id} className={cx('flex flex-wrap items-center gap-3 px-4 py-3', on && 'bg-sun-soft/50')}>
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                        <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="size-5 accent-brand" />
                        <ProductImage product={p} className="size-11 shrink-0 rounded-xl" />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{p.name}</span>
                          <span className="text-sm text-ink-3">{money(p.price)}</span>
                          {!p.active && <span className="ml-2"><Badge>Hidden</Badge></span>}
                          {clash.map((c) => <span key={c.id} className="ml-2"><Badge tone="sun">Also in {c.name}</Badge></span>)}
                        </span>
                      </label>
                      {on && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-ink-2 tabular-nums">{hasAtMostDecimals(rate, 2) && bps >= MIN_RATE * 100 && bps <= MAX_RATE * 100 ? `earns ${earns(p.price, bps)}` : ''}</span>
                          <div className="relative">
                            <Input inputMode="decimal" value={rate} onChange={(e) => setRate(p.id, e.target.value)} aria-label={`Commission for ${p.name} in percent`} className="w-24 py-2 pr-8" />
                            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-ink-3">%</span>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>
          <ErrorText error={v.formError(save.error)} />
        </form>
        <div className="flex gap-3 border-t border-line px-7 py-5">
          <Button type="button" variant="secondary" size="lg" onClick={onDone}>Cancel</Button>
          <Button type="submit" form="campaign-form" size="lg" className="flex-1" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : campaign ? 'Save changes' : `Start campaign${Object.keys(f.rates).length ? ` · ${Object.keys(f.rates).length} product${Object.keys(f.rates).length === 1 ? '' : 's'}` : ''}`}
          </Button>
        </div>
      </aside>
    </div>
  );
}
