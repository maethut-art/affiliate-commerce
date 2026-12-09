'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CommissionTable } from '@/components/commission-table';
import { NoteAction } from '@/components/note-action';
import { Badge, Button, Empty, ErrorText, Loading, PageHeader, Tabs } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { Commission, CommissionStatus } from '@/lib/types';

const TABS: { value: '' | CommissionStatus; label: string }[] = [
  { value: 'PENDING', label: 'Waiting for review' },
  { value: 'APPROVED', label: 'Approved (unpaid)' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: '', label: 'All' },
];

export default function AdminCommissionsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'' | CommissionStatus>('PENDING');
  const list = useQuery({ queryKey: ['admin', 'commissions', 'all'], queryFn: () => api<Commission[]>('/admin/commissions') });
  const review = useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: 'APPROVE' | 'REJECT'; note?: string }) =>
      api(`/admin/commissions/${id}/review`, { body: { decision, note } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'commissions'] });
      qc.invalidateQueries({ queryKey: ['admin', 'balances'] });
    },
  });

  const all = list.data ?? [];
  const shown = status ? all.filter((c) => c.status === status) : all;
  const total = shown.reduce((s, c) => s + c.amount, 0);

  return (
    <>
      <PageHeader
        title="Commissions"
        description="One commission per order placed through an affiliate link. Approve it once the buyer confirms the order arrived. Cancelled orders are rejected automatically."
      />
      <Tabs value={status} onChange={setStatus} items={TABS.map((t) => ({ ...t, count: t.value ? all.filter((c) => c.status === t.value).length : all.length }))} />
      <ErrorText error={review.error} />
      {list.isPending ? <Loading /> : list.error ? <ErrorText error={list.error} /> : shown.length === 0 ? (
        <Empty>No commissions here.</Empty>
      ) : (
        <>
          <p className="mb-3 text-ink-2">{shown.length} transaction{shown.length === 1 ? '' : 's'} · <span className="font-display text-lg font-bold text-ink tabular-nums">{money(total)}</span></p>
          <CommissionTable
            rows={shown}
            showAffiliate
            actions={(c) =>
              c.status === 'PENDING' && (
                <div className="flex flex-wrap justify-end gap-2">
                  {c.orderStatus === 'COMPLETED' ? (
                    <>
                      <NoteAction label="Reject" title="Reject this commission?" description="The affiliate will see your reason." disabled={review.isPending} onConfirm={(note) => review.mutate({ id: c.id, decision: 'REJECT', note })} />
                      <Button disabled={review.isPending} onClick={() => review.mutate({ id: c.id, decision: 'APPROVE' })}>Approve</Button>
                    </>
                  ) : (
                    <>
                      <Badge tone="sun">Waiting for buyer to confirm</Badge>
                      <NoteAction label="Reject" title="Reject this commission?" description="The affiliate will see your reason." disabled={review.isPending} onConfirm={(note) => review.mutate({ id: c.id, decision: 'REJECT', note })} />
                    </>
                  )}
                </div>
              )
            }
          />
        </>
      )}
    </>
  );
}
