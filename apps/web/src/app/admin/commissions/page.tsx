'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CommissionTable } from '@/components/commission-table';
import { NoteAction } from '@/components/note-action';
import { Button, Empty, ErrorText, Loading, PageHeader, Tabs } from '@/components/ui';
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
  const list = useQuery({
    queryKey: ['admin', 'commissions', status],
    queryFn: () => api<Commission[]>(`/admin/commissions${status ? `?status=${status}` : ''}`),
  });
  const review = useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: 'APPROVE' | 'REJECT'; note?: string }) =>
      api(`/admin/commissions/${id}/review`, { body: { decision, note } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'commissions'] });
      qc.invalidateQueries({ queryKey: ['admin', 'balances'] });
    },
  });
  const total = list.data?.reduce((s, c) => s + c.amount, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Commission transactions"
        description="Each order placed through an affiliate link creates one commission. Approve it once the order is completed. Cancelled orders are rejected automatically."
      />
      <Tabs value={status} onChange={(v) => setStatus(v as typeof status)} items={TABS} />
      <ErrorText error={review.error} />
      {list.isPending ? <Loading /> : list.error ? <ErrorText error={list.error} /> : list.data.length === 0 ? (
        <Empty>No commissions here.</Empty>
      ) : (
        <>
          <p className="mb-2 text-sm text-stone-600">{list.data.length} transactions · <span className="font-semibold tabular-nums">{money(total)}</span></p>
          <CommissionTable
            rows={list.data}
            showAffiliate
            actions={(c) =>
              c.status === 'PENDING' && (
                <div className="flex flex-wrap justify-end gap-2">
                  <NoteAction label="Reject" disabled={review.isPending} onConfirm={(note) => review.mutate({ id: c.id, decision: 'REJECT', note })} />
                  <Button
                    disabled={review.isPending || c.orderStatus !== 'COMPLETED'}
                    title={c.orderStatus !== 'COMPLETED' ? 'Available after the buyer confirms receipt' : undefined}
                    onClick={() => review.mutate({ id: c.id, decision: 'APPROVE' })}
                  >
                    Approve
                  </Button>
                </div>
              )
            }
          />
        </>
      )}
    </>
  );
}
