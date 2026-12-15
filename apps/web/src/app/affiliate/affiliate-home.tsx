'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDeferredValue, useEffect, useState } from 'react';
import { CommissionTable } from '@/components/commission-table';
import { ProductCard, ProductImage } from '@/components/product-card';
import { Badge, Button, ButtonLink, Card, CheckIcon, Empty, ErrorText, Field, Input, Loading, PageHeader, SectionTitle, Select, Stat, StatusBadge, Table, Tabs, Td, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { affiliateUrl, date, money, pct } from '@/lib/format';
import { previewOpen } from '@/lib/preview';
import { useCategoryNames, useMyAffiliate } from '@/lib/queries';
import { type AffiliateLink, type AffiliateProfile, type AffiliateSummary, type CampaignOffer, CHANNEL_TYPES, type ChannelType, type Commission, type CommissionStatus, type Payout, type Product } from '@/lib/types';
import { digitsOnly, firstError, isBlank, isHttpUrl, isWholeNumber, useFormValidation } from '@/lib/validation';

export function AffiliateHome() {
  const me = useMyAffiliate();
  if (me.isPending) return <Loading />;
  if (me.error) return <ErrorText error={me.error} />;
  const profile = me.data;

  if (!profile) return <Join />;
  if (profile.status === 'APPROVED') return <Dashboard profile={profile} />;
  if (profile.status === 'PENDING') return <Pending profile={profile} />;

  return (
    <>
      <PageHeader title="Affiliate program" />
      <Card className={cx('max-w-2xl', profile.status === 'REJECTED' ? 'bg-danger-soft' : 'bg-peach')}>
        <div className="flex items-center gap-3">
          <span className="font-display text-xl font-bold">{profile.displayName}</span>
          <StatusBadge status={profile.status} />
        </div>
        {profile.status === 'SUSPENDED' ? (
          <p className="mt-3 text-ink-2">Your affiliate account is paused, so your links don’t earn right now. Reason: <span className="font-semibold text-ink">{profile.reviewNote}</span></p>
        ) : (
          <p className="mt-3 text-ink-2">We couldn’t approve your application this time. Reason: <span className="font-semibold text-ink">{profile.reviewNote}</span>. Update your details below and try again.</p>
        )}
      </Card>
      {profile.status === 'REJECTED' && (
        <div className="mt-8">
          <ApplyForm initial={profile} />
        </div>
      )}
    </>
  );
}

// ---------- not joined ----------
const STEPS = [
  { title: 'Apply in 2 minutes', body: 'Tell us where you post and where to send your money.' },
  { title: 'Share your links', body: 'Pick any product and get your own link to post anywhere.' },
  { title: 'Get paid', body: 'Shops set a commission on each product. Earn it when someone buys — paid straight to your bank.' },
];

function Join() {
  // A /process preview can ask to show the application form. Scroll only this window, never a parent page.
  useEffect(() => {
    const form = previewOpen === 'apply' ? document.getElementById('apply') : null;
    if (form) window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 90);
  }, []);
  return (
    <>
      <section className="grid items-center gap-8 overflow-hidden rounded-[32px] bg-gradient-to-br from-sun-soft via-peach to-brand-soft p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
        <div>
          <Badge tone="brand">Affiliate program</Badge>
          <h1 className="mt-4 font-display text-5xl leading-[1.02] font-extrabold tracking-tight md:text-6xl">
            Share what you love. <span className="text-brand">Get paid.</span>
          </h1>
          <p className="mt-4 max-w-md text-[17px] text-ink-2">Post product links on TikTok, IG, YouTube or LINE and earn on every order your friends make. Free to join.</p>
          <ButtonLink href="#apply" size="lg" className="mt-6">Apply now</ButtonLink>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/illustrations/affiliate.jpg" alt="" className="aspect-[4/3] w-full rounded-[28px] object-cover shadow-pop" />
      </section>
      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-3xl border border-line bg-white p-6 shadow-soft">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-white">{i + 1}</span>
            <div className="mt-4 font-display text-xl font-bold">{s.title}</div>
            <p className="mt-1 text-ink-2">{s.body}</p>
          </li>
        ))}
      </ol>
      <div id="apply" className="mt-12 scroll-mt-24">
        <SectionTitle>Your application</SectionTitle>
        <ApplyForm />
      </div>
    </>
  );
}

const channelLabel = (c: string) => c.charAt(0) + c.slice(1).toLowerCase();

type ApplyFields = {
  displayName: string; channelType: ChannelType; channelUrl: string; audienceSize: string;
  bankName: string; bankAccountNo: string; bankAccountName: string;
};

/** e.g. textLength(v, 'Display name', 2, 80) → "Enter display name" / "Display name must be at least 2 characters". */
const textLength = (v: string, label: string, min: number, max: number) =>
  firstError(
    isBlank(v) && `Enter ${label.toLowerCase()}`,
    v.trim().length < min && `${label} must be at least ${min} characters`,
    v.trim().length > max && `${label} must be ${max} characters or fewer`,
  );

const validateChannel = (f: ApplyFields) => ({
  displayName: textLength(f.displayName, 'Display name', 2, 80),
  channelUrl: firstError(
    isBlank(f.channelUrl) && 'Enter your channel link',
    !isHttpUrl(f.channelUrl) && 'Enter a full link starting with https://',
    f.channelUrl.trim().length > 300 && 'Link must be 300 characters or fewer',
  ),
  audienceSize: firstError(!isBlank(f.audienceSize) && !isWholeNumber(f.audienceSize) && 'Followers must be a whole number, e.g. 12000'),
});

const validateBank = (f: ApplyFields) => ({
  bankName: textLength(f.bankName, 'Bank name', 2, 80),
  bankAccountNo: firstError(
    isBlank(f.bankAccountNo) && 'Enter your account number',
    !/^\d{10,15}$/.test(digitsOnly(f.bankAccountNo)) && 'Account number must be 10–15 digits',
  ),
  bankAccountName: textLength(f.bankAccountName, 'Account name', 2, 120),
});

function ApplyForm({ initial }: { initial?: AffiliateProfile }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<1 | 2>(1);
  const [f, setF] = useState<ApplyFields>({
    displayName: initial?.displayName ?? '',
    channelType: initial?.channelType ?? 'TIKTOK',
    channelUrl: initial?.channelUrl ?? '',
    audienceSize: initial?.audienceSize?.toString() ?? '',
    bankName: initial?.bankName ?? '',
    bankAccountNo: initial?.bankAccountNo ?? '',
    bankAccountName: initial?.bankAccountName ?? '',
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const channel = useFormValidation(f, validateChannel);
  const bank = useFormValidation(f, validateBank, { bank_account_taken: 'bankAccountNo', invalid_bank_account: 'bankAccountNo' });
  const apply = useMutation({
    onError: bank.onServerError,
    mutationFn: () =>
      api('/affiliate/me/apply', {
        body: {
          displayName: f.displayName.trim(),
          channelType: f.channelType,
          channelUrl: f.channelUrl.trim(),
          audienceSize: isBlank(f.audienceSize) ? undefined : Number(f.audienceSize),
          bankName: f.bankName.trim(),
          bankAccountNo: digitsOnly(f.bankAccountNo),
          bankAccountName: f.bankAccountName.trim(),
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['affiliate', 'me'] }),
  });

  return (
    <Card className="max-w-2xl p-7">
      <ol className="mb-6 flex gap-2 text-sm font-semibold">
        {['Your channel', 'Payout bank'].map((label, i) => (
          <li key={label} className={cx('flex items-center gap-2 rounded-full px-3 py-1.5', step === i + 1 ? 'bg-brand-soft text-brand' : 'text-ink-3')}>
            <span className={cx('flex size-6 items-center justify-center rounded-full text-xs', step > i + 1 ? 'bg-brand text-white' : step === i + 1 ? 'bg-brand text-white' : 'bg-peach')}>
              {step > i + 1 ? <CheckIcon className="size-3.5" /> : i + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (channel.check(e)) setStep(2); }}>
          <Field label="Display name" error={channel.errors.displayName}><Input name="displayName" required maxLength={80} value={f.displayName} onChange={set('displayName')} placeholder="e.g. Nok Reviews" /></Field>
          <Field label="Main channel">
            <Select value={f.channelType} onChange={set('channelType')}>
              {CHANNEL_TYPES.map((c) => <option key={c} value={c}>{channelLabel(c)}</option>)}
            </Select>
          </Field>
          <Field label="Channel link" error={channel.errors.channelUrl}><Input name="channelUrl" required type="url" maxLength={300} placeholder="https://" value={f.channelUrl} onChange={set('channelUrl')} /></Field>
          <Field label="Followers (optional)" error={channel.errors.audienceSize}><Input name="audienceSize" inputMode="numeric" value={f.audienceSize} onChange={set('audienceSize')} /></Field>
          <div className="sm:col-span-2"><Button type="submit" size="lg">Next: payout bank →</Button></div>
        </form>
      ) : (
        <form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (bank.check(e)) apply.mutate(); }}>
          <Field label="Bank" error={bank.errors.bankName}><Input name="bankName" required maxLength={80} value={f.bankName} onChange={set('bankName')} placeholder="e.g. Kasikornbank" /></Field>
          <Field label="Account number" error={bank.errors.bankAccountNo} hint="10–15 digits"><Input name="bankAccountNo" required inputMode="numeric" value={f.bankAccountNo} onChange={set('bankAccountNo')} /></Field>
          <div className="sm:col-span-2"><Field label="Account name" error={bank.errors.bankAccountName}><Input name="bankAccountName" required maxLength={120} value={f.bankAccountName} onChange={set('bankAccountName')} /></Field></div>
          <div className="space-y-3 sm:col-span-2">
            <ErrorText error={bank.formError(apply.error)} />
            <div className="flex gap-3">
              <Button type="button" variant="secondary" size="lg" onClick={() => setStep(1)}>← Back</Button>
              <Button type="submit" size="lg" disabled={apply.isPending}>{apply.isPending ? 'Sending…' : 'Send application'}</Button>
            </div>
          </div>
        </form>
      )}
    </Card>
  );
}

// ---------- pending ----------
function Pending({ profile }: { profile: AffiliateProfile }) {
  const names = useCategoryNames();
  const products = useQuery({ queryKey: ['products', '', ''], queryFn: () => api<Product[]>('/products?') });
  const timeline = [
    { label: 'Application sent', detail: date(profile.appliedAt), state: 'done' },
    { label: 'Team review', detail: 'Usually within 1–2 days', state: 'now' },
    { label: 'Start sharing', detail: 'Get links for any product', state: 'todo' },
  ] as const;

  return (
    <>
      <PageHeader image="/illustrations/affiliate.jpg" title="Almost there! ✿" description={<>Thanks, {profile.displayName}. We’re looking at your application.</>} />
      <Card className="max-w-2xl">
        <ol className="space-y-5">
          {timeline.map((t) => (
            <li key={t.label} className="flex items-center gap-4">
              <span className={cx('flex size-9 items-center justify-center rounded-full text-sm font-bold',
                t.state === 'done' && 'bg-brand text-white', t.state === 'now' && 'bg-sun-soft text-sun-ink ring-2 ring-sun', t.state === 'todo' && 'bg-peach text-ink-3')}>
                {t.state === 'done' ? <CheckIcon /> : t.state === 'now' ? '…' : '3'}
              </span>
              <div>
                <div className={cx('font-semibold', t.state === 'todo' && 'text-ink-3')}>{t.label}</div>
                <div className="text-sm text-ink-3">{t.detail}</div>
              </div>
            </li>
          ))}
        </ol>
      </Card>
      {products.data && products.data.length > 0 && (
        <section className="mt-12">
          <SectionTitle>Plan your first links</SectionTitle>
          <p className="-mt-2 mb-5 text-ink-2">Once you’re approved, you can get a link for any of these.</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.data.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} categoryName={names[p.categoryId]} />)}
          </div>
        </section>
      )}
    </>
  );
}

// ---------- approved ----------
function Dashboard({ profile }: { profile: AffiliateProfile }) {
  const [tab, setTab] = useState<'links' | 'commissions' | 'payouts'>('links');
  const summary = useQuery({ queryKey: ['affiliate', 'summary'], queryFn: () => api<AffiliateSummary>('/affiliate/me/summary') });
  const s = summary.data;

  return (
    <>
      <PageHeader image="/illustrations/affiliate.jpg" title={`Hey ${profile.displayName}!`} description="Your links, your earnings — all in one place." />
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Clicks" value={s?.clicks ?? '–'} />
        <Stat label="Orders" value={s?.orders ?? '–'} />
        <Stat label="Waiting" value={s ? money(s.pendingAmount) : '–'} hint="Until the order arrives" />
        <Stat label="Approved" value={s ? money(s.approvedAmount) : '–'} hint="In your next payout" />
        <Stat label="Paid to you" value={s ? money(s.paidAmount) : '–'} />
      </div>
      <NewLink />
      <div className="mt-10">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'links', label: 'My links' }, { value: 'commissions', label: 'Earnings' }, { value: 'payouts', label: 'Payouts' }]} />
        {tab === 'links' && <Links />}
        {tab === 'commissions' && <MyCommissions />}
        {tab === 'payouts' && <MyPayouts />}
      </div>
    </>
  );
}

/** How many search results to show at once in the link box (a chosen shop shows all its products). */
const SHOWN = 8;

function NewLink() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  // A shop the affiliate chose to browse; the search then looks only inside it.
  const [shop, setShop] = useState<{ id: string; name: string } | null>(null);
  const [made, setMade] = useState<{ productId: string; url: string } | null>(null);
  const params = new URLSearchParams({ ...(q && { q }), ...(shop && { sellerId: shop.id }) }).toString();
  const results = useQuery({
    queryKey: ['products', 'search', params],
    queryFn: () => api<Product[]>(`/products?${params}`),
    enabled: params.length > 0,
  });
  const offers = useOffers();
  const everything = useQuery({ queryKey: ['products', '', ''], queryFn: () => api<Product[]>('/products?'), enabled: !params });
  const byId = new Map((everything.data ?? []).map((p) => [p.id, p]));
  const top = (offers.data ?? []).flatMap((o) => byId.get(o.productId) ?? []).slice(0, 6);
  const offerFor = new Map((offers.data ?? []).map((o) => [o.productId, o]));
  const create = useMutation({
    mutationFn: (productId: string) => api<AffiliateLink>('/affiliate/me/links', { body: { productId } }),
    onSuccess: async (link) => {
      const url = affiliateUrl(link.productId, link.code);
      setMade({ productId: link.productId, url });
      await navigator.clipboard.writeText(url).catch(() => {});
      qc.invalidateQueries({ queryKey: ['affiliate', 'links'] });
    },
  });

  // Products that pay a commission first, highest rate first; the rest keep their order.
  const found = [...(results.data ?? [])].sort((a, b) => (offerFor.get(b.id)?.rateBps ?? 0) - (offerFor.get(a.id)?.rateBps ?? 0));
  // Shops whose name matches the search, with how many of their products were found.
  const shops = shop || !q ? [] : [...found.reduce((m, p) => {
    if (p.sellerName?.toLowerCase().includes(q.toLowerCase())) {
      const s = m.get(p.sellerId) ?? { id: p.sellerId, name: p.sellerName, count: 0 };
      m.set(p.sellerId, { ...s, count: s.count + 1 });
    }
    return m;
  }, new Map<string, { id: string; name: string; count: number }>()).values()];
  const openShop = (id: string, name: string) => {
    setShop({ id, name });
    setSearch('');
  };

  const row = (p: Product) => {
    const offer = offerFor.get(p.id);
    return (
      <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-3">
        <ProductImage product={p} className="size-12 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{p.name}</div>
          {p.sellerName && (
            shop?.id === p.sellerId
              ? <div className="truncate text-xs text-ink-3">🏪 {p.sellerName}</div>
              : <button type="button" onClick={() => openShop(p.sellerId, p.sellerName!)} className="max-w-full truncate text-left text-xs font-semibold text-brand hover:underline" title="See all products from this shop">🏪 {p.sellerName}</button>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-3">
            {money(p.price)}
            {offer ? <Badge tone="olive">Earn {pct(offer.rateBps)}</Badge> : <Badge>No commission now</Badge>}
          </div>
          {offer && <div className="mt-0.5 truncate text-xs text-ink-3">{offer.campaignName} · until {date(offer.endsAt)}</div>}
        </div>
        <Button disabled={create.isPending} onClick={() => create.mutate(p.id)}>
          {made?.productId === p.id ? 'Copied!' : 'Get link'}
        </Button>
      </li>
    );
  };

  return (
    <Card className="bg-sun-soft ring-1 ring-sun/40">
      <h2 className="font-display text-2xl font-bold">Create a new link ✦</h2>
      <p className="mt-1 text-sm text-ink-2">Search a product or a shop — we’ll make your link and copy it for you. You earn the commission its shop has set while their campaign runs.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {shop && (
          <span className="inline-flex items-center gap-2 rounded-full bg-ink py-1.5 pr-1.5 pl-4 text-sm font-semibold text-white">
            🏪 {shop.name}
            <button type="button" onClick={() => setShop(null)} aria-label={`Stop browsing ${shop.name}`} className="flex size-6 items-center justify-center rounded-full bg-white/15 hover:bg-white/30">✕</button>
          </span>
        )}
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={shop ? `Search in ${shop.name}` : 'Try “mango”, “earbuds” or a shop like “Chiang Mai”'}
          className="max-w-md flex-1"
          aria-label={shop ? `Search products in ${shop.name}` : 'Search products or shops'}
        />
      </div>

      {shops.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Shops</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {shops.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => openShop(s.id, s.name)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-[1.5px] ring-line ring-inset hover:bg-peach">
                  🏪 {s.name} <span className="font-normal text-ink-3">· {s.count} product{s.count === 1 ? '' : 's'} →</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {params ? (
        <>
          {(shop || shops.length > 0) && found.length > 0 && <h3 className="mt-5 text-xs font-semibold tracking-wide text-ink-3 uppercase">Products</h3>}
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {results.isPending ? <li><Loading /></li> : found.slice(0, shop ? undefined : SHOWN).map((p) => row(p))}
            {results.data?.length === 0 && <li className="text-sm text-ink-3">{shop ? `No products in ${shop.name} match.` : 'No products or shops match.'}</li>}
          </ul>
          {!shop && found.length > SHOWN && (
            <p className="mt-3 text-sm text-ink-3">Showing {SHOWN} of {found.length} — pick a shop or type more to narrow it down.</p>
          )}
        </>
      ) : top.length > 0 && (
        <>
          <h3 className="mt-5 text-xs font-semibold tracking-wide text-ink-3 uppercase">Top commissions right now</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">{top.map((p) => row(p))}</ul>
        </>
      )}
      {made && <p className="mt-4 rounded-2xl bg-white px-4 py-3 font-mono text-xs break-all">{made.url}</p>}
      <ErrorText error={create.error} />
    </Card>
  );
}

/** Products in a running campaign and the commission each pays. */
const useOffers = () => useQuery({ queryKey: ['affiliate', 'offers'], queryFn: () => api<CampaignOffer[]>('/affiliate/offers') });

function Links() {
  const links = useQuery({ queryKey: ['affiliate', 'links'], queryFn: () => api<AffiliateLink[]>('/affiliate/me/links') });
  const offers = useOffers();
  const offerFor = new Map((offers.data ?? []).map((o) => [o.productId, o]));
  const [copied, setCopied] = useState<string | null>(null);
  if (links.isPending) return <Loading />;
  if (links.error) return <ErrorText error={links.error} />;
  if (links.data.length === 0) return <Empty>No links yet — search for a product above to make your first one.</Empty>;
  return (
    <Table head={['Product', 'Link', 'Commission now', 'Clicks', 'Orders', 'Earned', '']}>
      {links.data.map((l) => {
        const url = affiliateUrl(l.productId, l.code);
        return (
          <tr key={l.id}>
            <Td className="font-semibold">{l.productName}<div className="text-sm font-normal text-ink-3">{money(l.productPrice)}</div></Td>
            <Td><span className="rounded-lg bg-cream px-2 py-1 font-mono text-xs">{l.code}</span></Td>
            <Td>{offerFor.has(l.productId) ? <Badge tone="olive">{pct(offerFor.get(l.productId)!.rateBps)}</Badge> : <span className="text-sm text-ink-3">None</span>}</Td>
            <Td className="tabular-nums">{l.clicks}</Td>
            <Td className="tabular-nums">{l.orders}</Td>
            <Td className="font-display text-lg font-bold tabular-nums">{money(l.earned)}</Td>
            <Td className="text-right">
              <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(l.id); }}>
                {copied === l.id ? 'Copied!' : 'Copy link'}
              </Button>
            </Td>
          </tr>
        );
      })}
    </Table>
  );
}

const STATUS_TABS: { value: '' | CommissionStatus; label: string }[] = [
  { value: '', label: 'All' }, { value: 'PENDING', label: 'Waiting' }, { value: 'APPROVED', label: 'Approved' }, { value: 'PAID', label: 'Paid' }, { value: 'REJECTED', label: 'Rejected' },
];

function MyCommissions() {
  const [status, setStatus] = useState<'' | CommissionStatus>('');
  const rows = useQuery({
    queryKey: ['affiliate', 'commissions', status],
    queryFn: () => api<Commission[]>(`/affiliate/me/commissions${status ? `?status=${status}` : ''}`),
  });
  return (
    <>
      <Tabs value={status} onChange={setStatus} items={STATUS_TABS} />
      {rows.isPending ? <Loading /> : rows.error ? <ErrorText error={rows.error} /> : rows.data.length === 0 ? <Empty>Nothing here yet.</Empty> : <CommissionTable rows={rows.data} />}
    </>
  );
}

function MyPayouts() {
  const rows = useQuery({ queryKey: ['affiliate', 'payouts'], queryFn: () => api<Payout[]>('/affiliate/me/payouts') });
  if (rows.isPending) return <Loading />;
  if (rows.error) return <ErrorText error={rows.error} />;
  if (rows.data.length === 0) return <Empty>No payouts yet. Approved earnings are paid to your bank in the next payout.</Empty>;
  return (
    <Table head={['Date', 'Reference', 'Commissions', 'Amount']}>
      {rows.data.map((p) => (
        <tr key={p.id}>
          <Td className="text-ink-3">{date(p.createdAt)}</Td>
          <Td className="font-mono text-sm">{p.reference}</Td>
          <Td className="tabular-nums">{p.commissionCount}</Td>
          <Td className="font-display text-lg font-bold tabular-nums">{money(p.amount)}</Td>
        </tr>
      ))}
    </Table>
  );
}
