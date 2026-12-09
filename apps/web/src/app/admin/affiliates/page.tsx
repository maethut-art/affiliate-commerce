'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { NoteAction } from '@/components/note-action';
import { Avatar, Button, Empty, ErrorText, Loading, PageHeader, StatusBadge, Table, Tabs, Td } from '@/components/ui';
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
  // Fetch everyone once and filter here, so each tab can show its count.
  const list = useQuery({ queryKey: ['admin', 'affiliates', 'all'], queryFn: () => api<AffiliateListItem[]>('/admin/affiliates') });
  const review = useMutation({
    mutationFn: ({ userId, decision, note }: { userId: string; decision: AffiliateDecision; note?: string }) =>
      api(`/admin/affiliates/${userId}/review`, { body: { decision, note } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'affiliates'] }),
  });

  const all = list.data ?? [];
  const shown = status ? all.filter((a) => a.status === status) : all;

  return (
    <>
      <PageHeader title="Affiliates" description="Approve new creators. Suspending someone stops their links from earning." />
      <Tabs value={status} onChange={setStatus} items={TABS.map((t) => ({ ...t, count: t.value ? all.filter((a) => a.status === t.value).length : all.length }))} />
      <ErrorText error={review.error} />
      {list.isPending ? <Loading /> : list.error ? <ErrorText error={list.error} /> : shown.length === 0 ? (
        <Empty>{status === 'PENDING' ? 'No one is waiting — inbox zero! ✿' : 'No affiliates here.'}</Empty>
      ) : (
        <Table head={['Affiliate', 'Channel', 'Payout account', 'Applied', 'Status', '']}>
          {shown.map((a) => (
            <tr key={a.userId}>
              <Td>
                <div className="flex items-center gap-3">
                  <Avatar name={a.displayName} tone="brand" />
                  <div>
                    <div className="font-semibold">{a.displayName}</div>
                    <div className="text-sm text-ink-3">{a.userName} · {a.email}</div>
                  </div>
                </div>
              </Td>
              <Td>
                <a href={a.channelUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand capitalize hover:underline">{a.channelType.toLowerCase()} ↗</a>
                {a.audienceSize != null && <div className="text-sm text-ink-3">{a.audienceSize.toLocaleString()} followers</div>}
              </Td>
              <Td className="text-sm text-ink-2">{a.bankName}<br /><span className="font-mono">{a.bankAccountNo}</span><br />{a.bankAccountName}</Td>
              <Td className="whitespace-nowrap text-ink-3">{date(a.appliedAt)}</Td>
              <Td>
                <StatusBadge status={a.status} />
                {a.reviewNote && <div className="mt-1 max-w-48 text-xs text-ink-3">{a.reviewNote}</div>}
              </Td>
              <Td>
                <div className="flex flex-wrap justify-end gap-2">
                  {a.status === 'PENDING' && (
                    <>
                      <NoteAction
                        label="Reject"
                        title={`Reject ${a.displayName}?`}
                        description="They can fix their details and apply again."
                        disabled={review.isPending}
                        onConfirm={(note) => review.mutate({ userId: a.userId, decision: 'REJECT', note })}
                      />
                      <Button disabled={review.isPending} onClick={() => review.mutate({ userId: a.userId, decision: 'APPROVE' })}>Approve</Button>
                    </>
                  )}
                  {a.status === 'APPROVED' && (
                    <NoteAction
                      label="Suspend"
                      title={`Suspend ${a.displayName}?`}
                      description="Their links stop earning until you reinstate them."
                      disabled={review.isPending}
                      onConfirm={(note) => review.mutate({ userId: a.userId, decision: 'SUSPEND', note })}
                    />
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
