'use client';

import { useQuery } from '@tanstack/react-query';
import { ButtonLink, Card, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { AffiliateListItem, Commission, PayableBalance } from '@/lib/types';
import { useAuth } from '@/stores/auth';

export default function AdminOverviewPage() {
  const user = useAuth((s) => s.user);
  const applicants = useQuery({ queryKey: ['admin', 'affiliates', 'all'], queryFn: () => api<AffiliateListItem[]>('/admin/affiliates') });
  const commissions = useQuery({ queryKey: ['admin', 'commissions', 'PENDING'], queryFn: () => api<Commission[]>('/admin/commissions?status=PENDING') });
  const balances = useQuery({ queryKey: ['admin', 'balances'], queryFn: () => api<PayableBalance[]>('/admin/payouts/balances') });

  const pendingApps = applicants.data?.filter((a) => a.status === 'PENDING').length;
  const ready = commissions.data?.filter((c) => c.orderStatus === 'COMPLETED');
  const waiting = commissions.data ? commissions.data.length - (ready?.length ?? 0) : undefined;
  const owed = balances.data?.reduce((s, b) => s + b.amount, 0);

  const cards = [
    {
      count: pendingApps, label: 'affiliate applications', tone: 'bg-sun-soft',
      body: 'New creators waiting to hear back.', href: '/admin/affiliates', cta: 'Review applications',
    },
    {
      count: ready?.length, label: 'commissions ready to approve', tone: 'bg-olive-soft',
      body: waiting ? `${waiting} more are waiting for the buyer to confirm delivery.` : 'Buyers confirmed these orders arrived.',
      href: '/admin/commissions', cta: 'Review commissions',
    },
    {
      count: balances.data?.length, label: 'affiliates to pay', tone: 'bg-teal-soft',
      body: owed !== undefined ? `${money(owed)} approved and owed in total.` : '…', href: '/admin/payouts', cta: 'Go to payouts',
    },
  ];

  return (
    <>
      <PageHeader image="/illustrations/admin.jpg" title={`Good day, ${user?.name.split(' ')[0] ?? 'admin'}!`} description="Here’s what needs your attention today." />
      <div className="grid gap-5 md:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.href} className={`${c.tone} flex flex-col border-transparent`}>
            <div className="font-display text-6xl font-extrabold tabular-nums">{c.count ?? '–'}</div>
            <div className="mt-1 font-semibold">{c.label}</div>
            <p className="mt-2 flex-1 text-sm text-ink-2">{c.body}</p>
            <ButtonLink href={c.href} variant={c.count ? 'primary' : 'secondary'} className="mt-5 self-start">{c.cta} →</ButtonLink>
          </Card>
        ))}
      </div>
    </>
  );
}
