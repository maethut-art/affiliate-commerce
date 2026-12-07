'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CommissionTable } from '@/components/commission-table';
import { Button, Card, Empty, ErrorText, Field, Input, Loading, PageHeader, Select, Stat, StatusBadge, Table, Tabs, Td, TextLink } from '@/components/ui';
import { api } from '@/lib/api';
import { affiliateUrl, date, money } from '@/lib/format';
import { useMyAffiliate } from '@/lib/queries';
import { AffiliateLink, AffiliateProfile, AffiliateSummary, CHANNEL_TYPES, Commission, CommissionStatus, Payout } from '@/lib/types';

export function AffiliateHome() {
  const me = useMyAffiliate();
  if (me.isPending) return <Loading />;
  if (me.error) return <ErrorText error={me.error} />;
  const profile = me.data;

  if (!profile) {
    return (
      <>
        <PageHeader title="Become an affiliate" description="Share product links on your channels and earn commission on every completed order. Applications are reviewed by our team." />
        <ApplyForm />
      </>
    );
  }
  if (profile.status === 'APPROVED') return <Dashboard profile={profile} />;

  return (
    <>
      <PageHeader title="Affiliate program" />
      <Card className="max-w-2xl">
        <div className="flex items-center gap-2">
          <span className="font-medium">{profile.displayName}</span>
          <StatusBadge status={profile.status} />
        </div>
        {profile.status === 'PENDING' && (
          <p className="mt-2 text-sm text-stone-600">Your application was submitted on {date(profile.appliedAt)} and is waiting for admin review.</p>
        )}
        {profile.status === 'SUSPENDED' && (
          <p className="mt-2 text-sm text-stone-600">Your affiliate account is suspended. Your links no longer earn commission. Reason: {profile.reviewNote}</p>
        )}
        {profile.status === 'REJECTED' && (
          <p className="mt-2 text-sm text-stone-600">Your application was not approved. Reason: <span className="font-medium">{profile.reviewNote}</span>. You can update your details and apply again.</p>
        )}
      </Card>
      {profile.status === 'REJECTED' && (
        <div className="mt-6">
          <ApplyForm initial={profile} />
        </div>
      )}
    </>
  );
}

function ApplyForm({ initial }: { initial?: AffiliateProfile }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    displayName: initial?.displayName ?? '',
    channelType: initial?.channelType ?? 'TIKTOK',
    channelUrl: initial?.channelUrl ?? '',
    audienceSize: initial?.audienceSize?.toString() ?? '',
    bankName: initial?.bankName ?? '',
    bankAccountNo: initial?.bankAccountNo ?? '',
    bankAccountName: initial?.bankAccountName ?? '',
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const apply = useMutation({
    mutationFn: () => api('/affiliate/me/apply', { body: { ...f, audienceSize: f.audienceSize ? Number(f.audienceSize) : undefined } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['affiliate', 'me'] }),
  });

  return (
    <Card className="max-w-2xl">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); apply.mutate(); }}>
        <div className="sm:col-span-2 text-sm font-semibold text-stone-800">Your channel</div>
        <Field label="Display name"><Input required minLength={2} value={f.displayName} onChange={set('displayName')} /></Field>
        <Field label="Main channel">
          <Select value={f.channelType} onChange={set('channelType')}>
            {CHANNEL_TYPES.map((c) => <option key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</option>)}
          </Select>
        </Field>
        <Field label="Channel URL"><Input required type="url" placeholder="https://" value={f.channelUrl} onChange={set('channelUrl')} /></Field>
        <Field label="Followers (optional)"><Input type="number" min={0} value={f.audienceSize} onChange={set('audienceSize')} /></Field>
        <div className="sm:col-span-2 mt-2 text-sm font-semibold text-stone-800">Payout bank account</div>
        <Field label="Bank"><Input required value={f.bankName} onChange={set('bankName')} placeholder="e.g. Kasikornbank" /></Field>
        <Field label="Account number" hint="10–15 digits, no dashes"><Input required pattern="\d{10,15}" inputMode="numeric" value={f.bankAccountNo} onChange={set('bankAccountNo')} /></Field>
        <Field label="Account name"><Input required value={f.bankAccountName} onChange={set('bankAccountName')} /></Field>
        <div className="sm:col-span-2 space-y-3">
          <ErrorText error={apply.error} />
          <Button type="submit" disabled={apply.isPending}>{apply.isPending ? 'Submitting…' : 'Submit application'}</Button>
        </div>
      </form>
    </Card>
  );
}

function Dashboard({ profile }: { profile: AffiliateProfile }) {
  const [tab, setTab] = useState('links');
  const summary = useQuery({ queryKey: ['affiliate', 'summary'], queryFn: () => api<AffiliateSummary>('/affiliate/me/summary') });
  const s = summary.data;

  return (
    <>
      <PageHeader
        title="Affiliate dashboard"
        description={<>Signed in as <span className="font-medium">{profile.displayName}</span>. To get a link, open any product in the <TextLink href="/">shop</TextLink> and click “Get my link”.</>}
      />
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Clicks" value={s?.clicks ?? '–'} />
        <Stat label="Orders" value={s?.orders ?? '–'} />
        <Stat label="Pending" value={s ? money(s.pendingAmount) : '–'} hint="Waiting for admin review" />
        <Stat label="Approved" value={s ? money(s.approvedAmount) : '–'} hint="Will be paid in the next payout" />
        <Stat label="Paid" value={s ? money(s.paidAmount) : '–'} />
      </div>
      <Tabs value={tab} onChange={setTab} items={[{ value: 'links', label: 'My links' }, { value: 'commissions', label: 'Commissions' }, { value: 'payouts', label: 'Payouts' }]} />
      {tab === 'links' && <Links />}
      {tab === 'commissions' && <MyCommissions />}
      {tab === 'payouts' && <MyPayouts />}
    </>
  );
}

function Links() {
  const links = useQuery({ queryKey: ['affiliate', 'links'], queryFn: () => api<AffiliateLink[]>('/affiliate/me/links') });
  const [copied, setCopied] = useState<string | null>(null);
  if (links.isPending) return <Loading />;
  if (links.error) return <ErrorText error={links.error} />;
  if (links.data.length === 0) return <Empty>No links yet. Open a product in the <TextLink href="/">shop</TextLink> to create one.</Empty>;
  return (
    <Table head={['Product', 'Link', 'Clicks', 'Orders', 'Earned', '']}>
      {links.data.map((l) => {
        const url = affiliateUrl(l.productId, l.code);
        return (
          <tr key={l.id}>
            <Td className="font-medium">{l.productName}<div className="text-xs font-normal text-stone-500">{money(l.productPrice)}</div></Td>
            <Td className="font-mono text-xs text-stone-600">{url}</Td>
            <Td className="tabular-nums">{l.clicks}</Td>
            <Td className="tabular-nums">{l.orders}</Td>
            <Td className="tabular-nums">{money(l.earned)}</Td>
            <Td>
              <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(l.id); }}>
                {copied === l.id ? 'Copied' : 'Copy'}
              </Button>
            </Td>
          </tr>
        );
      })}
    </Table>
  );
}

const STATUS_TABS: { value: '' | CommissionStatus; label: string }[] = [
  { value: '', label: 'All' }, { value: 'PENDING', label: 'Pending' }, { value: 'APPROVED', label: 'Approved' }, { value: 'PAID', label: 'Paid' }, { value: 'REJECTED', label: 'Rejected' },
];

function MyCommissions() {
  const [status, setStatus] = useState<'' | CommissionStatus>('');
  const rows = useQuery({
    queryKey: ['affiliate', 'commissions', status],
    queryFn: () => api<Commission[]>(`/affiliate/me/commissions${status ? `?status=${status}` : ''}`),
  });
  return (
    <>
      <Tabs value={status} onChange={(v) => setStatus(v as typeof status)} items={STATUS_TABS} />
      {rows.isPending ? <Loading /> : rows.error ? <ErrorText error={rows.error} /> : rows.data.length === 0 ? <Empty>No commissions.</Empty> : <CommissionTable rows={rows.data} />}
    </>
  );
}

function MyPayouts() {
  const rows = useQuery({ queryKey: ['affiliate', 'payouts'], queryFn: () => api<Payout[]>('/affiliate/me/payouts') });
  if (rows.isPending) return <Loading />;
  if (rows.error) return <ErrorText error={rows.error} />;
  if (rows.data.length === 0) return <Empty>No payouts yet.</Empty>;
  return (
    <Table head={['Date', 'Reference', 'Commissions', 'Amount']}>
      {rows.data.map((p) => (
        <tr key={p.id}>
          <Td className="text-stone-500">{date(p.createdAt)}</Td>
          <Td className="font-mono text-xs">{p.reference}</Td>
          <Td className="tabular-nums">{p.commissionCount}</Td>
          <Td className="font-semibold tabular-nums">{money(p.amount)}</Td>
        </tr>
      ))}
    </Table>
  );
}
