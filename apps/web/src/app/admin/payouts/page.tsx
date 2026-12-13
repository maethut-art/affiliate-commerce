'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Avatar, Button, Dialog, Empty, ErrorText, Field, Input, Loading, PageHeader, SectionTitle, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { date, money } from '@/lib/format';
import type { PayableBalance, Payout } from '@/lib/types';
import { firstError, isBlank, useFormValidation } from '@/lib/validation';

export default function AdminPayoutsPage() {
  const balances = useQuery({ queryKey: ['admin', 'balances'], queryFn: () => api<PayableBalance[]>('/admin/payouts/balances') });
  const history = useQuery({ queryKey: ['admin', 'payouts'], queryFn: () => api<Payout[]>('/admin/payouts') });
  const [paying, setPaying] = useState<PayableBalance | null>(null);

  return (
    <>
      <PageHeader title="Payouts" description="Transfer approved earnings to each affiliate’s bank, then record the transfer reference here." />
      <SectionTitle>Ready to pay</SectionTitle>
      {balances.isPending ? <Loading /> : balances.error ? <ErrorText error={balances.error} /> : balances.data.length === 0 ? (
        <Empty>Nobody is owed anything right now.</Empty>
      ) : (
        <Table head={['Affiliate', 'Bank account', 'Commissions', 'Amount', '']}>
          {balances.data.map((b) => (
            <tr key={b.affiliateUserId}>
              <Td><div className="flex items-center gap-3"><Avatar name={b.displayName} tone="teal" /><span className="font-semibold">{b.displayName}</span></div></Td>
              <Td className="text-sm text-ink-2">{b.bankName} · <span className="font-mono">{b.bankAccountNo}</span><br />{b.bankAccountName}</Td>
              <Td className="tabular-nums">{b.commissionCount}</Td>
              <Td className="font-display text-lg font-bold tabular-nums">{money(b.amount)}</Td>
              <Td className="text-right"><Button onClick={() => setPaying(b)}>Pay…</Button></Td>
            </tr>
          ))}
        </Table>
      )}
      {paying && <PayDialog key={paying.affiliateUserId} b={paying} onClose={() => setPaying(null)} />}

      <div className="mt-12">
        <SectionTitle>Payout history</SectionTitle>
        {history.isPending ? <Loading /> : history.error ? <ErrorText error={history.error} /> : history.data.length === 0 ? (
          <Empty>No payouts yet.</Empty>
        ) : (
          <Table head={['Date', 'Affiliate', 'Reference', 'Commissions', 'Amount']}>
            {history.data.map((p) => (
              <tr key={p.id}>
                <Td className="text-ink-3">{date(p.createdAt)}</Td>
                <Td className="font-semibold">{p.affiliateName}</Td>
                <Td className="font-mono text-sm">{p.reference}</Td>
                <Td className="tabular-nums">{p.commissionCount}</Td>
                <Td className="font-display text-lg font-bold tabular-nums">{money(p.amount)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </>
  );
}

function PayDialog({ b, onClose }: { b: PayableBalance; onClose: () => void }) {
  const qc = useQueryClient();
  const [reference, setReference] = useState('');
  const v = useFormValidation(
    { reference },
    (f) => ({
      reference: firstError(
        isBlank(f.reference) && 'Enter the transfer reference from the bank slip',
        f.reference.trim().length > 100 && 'Reference must be 100 characters or fewer',
      ),
    }),
    { payout_reference_taken: 'reference', reference_required: 'reference' },
  );
  const pay = useMutation({
    onError: v.onServerError,
    mutationFn: () => api('/admin/payouts', { body: { affiliateUserId: b.affiliateUserId, reference: reference.trim() } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      onClose();
    },
  });
  return (
    <Dialog open title={`Pay ${b.displayName}`} onClose={onClose}>
      <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (v.check(e)) pay.mutate(); }}>
        <div className="rounded-3xl bg-cream p-5">
          <div className="font-display text-4xl font-extrabold tabular-nums">{money(b.amount)}</div>
          <div className="mt-1 text-sm text-ink-3">{b.commissionCount} approved commission{b.commissionCount === 1 ? '' : 's'}</div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-ink-3">Bank</dt><dd className="font-semibold">{b.bankName}</dd>
            <dt className="text-ink-3">Account</dt><dd className="font-mono font-semibold">{b.bankAccountNo}</dd>
            <dt className="text-ink-3">Name</dt><dd className="font-semibold">{b.bankAccountName}</dd>
          </dl>
        </div>
        <Field label="Transfer reference" hint="From your bank’s transfer slip. Each reference can be used once." error={v.errors.reference}>
          <Input name="reference" autoFocus required maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. KB-20261209-0042" />
        </Field>
        <p className="rounded-2xl bg-sun-soft px-4 py-3 text-sm text-sun-ink">⚠ Make the bank transfer first. Marking as paid can’t be undone.</p>
        <ErrorText error={v.formError(pay.error)} />
        <div className="flex gap-3">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="lg" className="flex-1" disabled={pay.isPending}>{pay.isPending ? 'Saving…' : 'Mark as paid'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
