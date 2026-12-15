'use client';

import Link from 'next/link';
import { LivePreview, previewSrc } from '@/components/live-preview';
import { Badge, ButtonLink, Card, PageHeader, StatusBadge, cx } from '@/components/ui';
import { MOCK_PRODUCT_ID } from '@/lib/preview-mock';
import { type Actor, ACTORS, BRANCHES, PROCESS, type ProcessStep } from './steps';

const ActorBadge = ({ actor }: { actor: Actor }) => <Badge tone={ACTORS[actor].tone}>{ACTORS[actor].label}</Badge>;

export function ProcessBoard() {
  return (
    <>
      <PageHeader
        title="How an order flows"
        description="One order from start to finish, across every role: who does what, and what the platform does next. Previews show each person’s real screen with example data."
        actions={<ButtonLink href="/journey" variant="secondary">Journeys by role →</ButtonLink>}
      />

      <Overview />

      <ol className="relative mt-10 space-y-8 before:absolute before:top-6 before:bottom-6 before:left-[19px] before:w-[3px] before:rounded-full before:bg-line">
        {PROCESS.map((step, i) => <Step key={step.title} n={i + 1} step={step} />)}
      </ol>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-bold tracking-tight md:text-[28px]">When things go differently</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {BRANCHES.map((b) => (
            <Card key={b.when} className="py-5">
              <div className="flex items-center gap-2">
                <ActorBadge actor={b.actor} />
                <span className="font-semibold">{b.when}</span>
              </div>
              <p className="mt-2 text-ink-2">{b.then}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}

/** All steps at a glance, coloured by who does them. Each one jumps to its step. */
function Overview() {
  return (
    <Card className="py-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Who</span>
        {(Object.keys(ACTORS) as Actor[]).map((a) => (
          <span key={a} className="flex items-center gap-1.5 font-semibold">
            <span className={cx('size-2.5 rounded-full', ACTORS[a].dot)} />
            {ACTORS[a].label}
          </span>
        ))}
      </div>
      <ol className="mt-4 flex flex-wrap items-center gap-2">
        {PROCESS.map((s, i) => (
          <li key={s.title} className="flex items-center gap-2">
            {i > 0 && <span className="text-ink-3" aria-hidden>→</span>}
            <a href={`#step-${i + 1}`} className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-3.5 pl-1.5 text-sm font-medium ring-[1.5px] ring-line ring-inset hover:bg-peach">
              <span className={cx('flex size-6 items-center justify-center rounded-full text-xs font-bold', ACTORS[s.actor].dot, s.actor === 'affiliate' ? 'text-ink' : 'text-white')}>{i + 1}</span>
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Step({ n, step }: { n: number; step: ProcessStep }) {
  const actor = ACTORS[step.actor];
  const src = step.path.replace('{productId}', MOCK_PRODUCT_ID);
  return (
    <li id={`step-${n}`} className="relative grid scroll-mt-24 gap-5 pl-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <span className={cx('absolute top-4 left-0 flex size-10 items-center justify-center rounded-full font-display text-lg font-bold ring-4 ring-cream', actor.dot, step.actor === 'affiliate' ? 'text-ink' : 'text-white')}>{n}</span>
      <Card className="h-fit">
        <ActorBadge actor={step.actor} />
        <h3 className="mt-3 font-display text-xl font-bold">{step.title}</h3>
        <p className="mt-1.5 text-[15px]"><span className="font-semibold">{actor.label}:</span> <span className="text-ink-2">{step.action}</span></p>
        <div className="mt-3 rounded-2xl bg-cream px-3.5 py-2.5 text-sm">
          <span className="font-semibold">Platform → </span>
          <span className="text-ink-2">{step.result}</span>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
          <dt className="text-ink-3">Order</dt>
          <dd>{step.order ? <StatusBadge status={step.order} /> : <span className="text-ink-3">not placed yet</span>}</dd>
          <dt className="text-ink-3">Commission</dt>
          <dd>{step.commission ? <StatusBadge status={step.commission} /> : <span className="text-ink-3">none yet</span>}</dd>
        </dl>
      </Card>
      <div>
        <LivePreview src={previewSrc(src, step.as)} title={step.title} />
        {!step.path.includes('{productId}') && (
          <div className="mt-2 text-right">
            <Link href={step.path} className="text-sm font-semibold text-brand hover:underline">Open page →</Link>
          </div>
        )}
      </div>
    </li>
  );
}
