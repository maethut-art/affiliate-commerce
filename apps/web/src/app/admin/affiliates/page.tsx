'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { NoteAction } from '@/components/note-action';
import { Button, Empty, ErrorText, Loading, PageHeader, StatusBadge, Table, Tabs, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { date } from '@/lib/format';
import type { AffiliateDecision, AffiliateListItem, AffiliateStatus } from '@/lib/types';

const TABS: { value: '' | AffiliateStatus; label: string }[] = [
  { value: 'PENDING', label: 'Waiting for review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: '', label: 'All' },
];

export default function AdminAffiliatesPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'' | AffiliateStatus>('PENDING');
  const list = useQuery({
    queryKey: ['admin', 'affiliates', status],
    queryFn: () => api<AffiliateListItem[]>(`/admin/affiliates${status ? `?status=${status}` : ''}`),
  });
  const review = useMutation({
    mutationFn: ({ userId, decision, note }: { userId: string; decision: AffiliateDecision; note?: string }) =>
      api(`/admin/affiliates/${userId}/review`, { body: { decision, note } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'affiliates'] }),
  });

  return (
    <>
      <PageHeader title="Affiliates" description="Approve or reject affiliate applications. Suspending an affiliate stops their links from earning commission." />
      <Tabs value={status} onChange={(v) => setStatus(v as typeof status)} items={TABS} />
      <ErrorText error={review.error} />
      {list.isPending ? <Loading /> : list.error ? <ErrorText error={list.error} /> : list.data.length === 0 ? (
        <Empty>No affiliates here.</Empty>
      ) : (
        <Table head={['Affiliate', 'Channel', 'Payout account', 'Applied', 'Status', '']}>
          {list.data.map((a) => (
            <tr key={a.userId}>
              <Td>
                <div className="font-medium">{a.displayName}</div>
                <div className="text-xs text-stone-500">{a.userName} · {a.email}</div>
              </Td>
              <Td>
                <a href={a.channelUrl} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">{a.channelType.toLowerCase()}</a>
                {a.audienceSize != null && <div className="text-xs text-stone-500">{a.audienceSize.toLocaleString()} followers</div>}
              </Td>
              <Td className="text-xs text-stone-600">{a.bankName}<br /><span className="font-mono">{a.bankAccountNo}</span><br />{a.bankAccountName}</Td>
              <Td className="whitespace-nowrap text-stone-500">{date(a.appliedAt)}</Td>
              <Td>
                <StatusBadge status={a.status} />
                {a.reviewNote && <div className="mt-1 max-w-48 text-xs text-stone-500">{a.reviewNote}</div>}
              </Td>
              <Td>
                <div className="flex flex-wrap justify-end gap-2">
                  {a.status === 'PENDING' && (
                    <>
                      <NoteAction label="Reject" disabled={review.isPending} onConfirm={(note) => review.mutate({ userId: a.userId, decision: 'REJECT', note })} />
                      <Button disabled={review.isPending} onClick={() => review.mutate({ userId: a.userId, decision: 'APPROVE' })}>Approve</Button>
                    </>
                  )}
                  {a.status === 'APPROVED' && (
                    <NoteAction label="Suspend" disabled={review.isPending} onConfirm={(note) => review.mutate({ userId: a.userId, decision: 'SUSPEND', note })} />
                  )}
                  {a.status === 'SUSPENDED' && (
                    <Button variant="secondary" disabled={review.isPending} onClick={() => review.mutate({ userId: a.userId, decision: 'REINSTATE' })}>Reinstate</Button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
