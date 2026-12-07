'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Empty, ErrorText, Input, Loading, PageHeader, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { date, money } from '@/lib/format';
import type { PayableBalance, Payout } from '@/lib/types';

export default function AdminPayoutsPage() {
  const balances = useQuery({ queryKey: ['admin', 'balances'], queryFn: () => api<PayableBalance[]>('/admin/payouts/balances') });
  const history = useQuery({ queryKey: ['admin', 'payouts'], queryFn: () => api<Payout[]>('/admin/payouts') });

  return (
    <>
      <PageHeader title="Payouts" description="Transfer approved commissions to the affiliate's bank account, then record the transfer reference. This marks the commissions as paid." />
      <h2 className="mb-3 text-sm font-semibold text-stone-800">Ready to pay</h2>
      {balances.isPending ? <Loading /> : balances.error ? <ErrorText error={balances.error} /> : balances.data.length === 0 ? (
        <Empty>No approved commissions waiting for payout.</Empty>
      ) : (
        <Table head={['Affiliate', 'Bank account', 'Commissions', 'Amount', '']}>
          {balances.data.map((b) => <BalanceRow key={b.affiliateUserId} b={b} />)}
        </Table>
      )}
      <h2 className="mt-10 mb-3 text-sm font-semibold text-stone-800">Payout history</h2>
      {history.isPending ? <Loading /> : history.error ? <ErrorText error={history.error} /> : history.data.length === 0 ? (
        <Empty>No payouts yet.</Empty>
      ) : (
        <Table head={['Date', 'Affiliate', 'Reference', 'Commissions', 'Amount']}>
          {history.data.map((p) => (
            <tr key={p.id}>
              <Td className="text-stone-500">{date(p.createdAt)}</Td>
              <Td className="font-medium">{p.affiliateName}</Td>
              <Td className="font-mono text-xs">{p.reference}</Td>
              <Td className="tabular-nums">{p.commissionCount}</Td>
              <Td className="font-semibold tabular-nums">{money(p.amount)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

function BalanceRow({ b }: { b: PayableBalance }) {
  const qc = useQueryClient();
  const [reference, setReference] = useState('');
  const pay = useMutation({
    mutationFn: () => api('/admin/payouts', { body: { affiliateUserId: b.affiliateUserId, reference } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
  return (
    <tr>
      <Td className="font-medium">{b.displayName}</Td>
      <Td className="text-xs text-stone-600">{b.bankName} · <span className="font-mono">{b.bankAccountNo}</span><br />{b.bankAccountName}</Td>
      <Td className="tabular-nums">{b.commissionCount}</Td>
      <Td className="font-semibold tabular-nums">{money(b.amount)}</Td>
      <Td>
        <form className="flex justify-end gap-2" onSubmit={(e) => { e.preventDefault(); pay.mutate(); }}>
          <Input required placeholder="Transfer reference" value={reference} onChange={(e) => setReference(e.target.value)} className="w-44 py-1.5" />
          <Button type="submit" disabled={pay.isPending || !reference.trim()}>Mark paid</Button>
        </form>
        {pay.error && <p className="mt-1 text-right text-xs text-rose-700">{pay.error.message}</p>}
      </Td>
    </tr>
  );
}
