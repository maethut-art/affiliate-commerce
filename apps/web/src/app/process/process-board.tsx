'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { LivePreview, previewSrc } from '@/components/live-preview';
import { Card, PageHeader, StatusBadge, cx } from '@/components/ui';
import { MOCK_PRODUCT_ID } from '@/lib/preview-mock';
import { ActorBadge } from './actor-badge';
import { type Actor, ACTORS, type Flow, FLOWS, type ProcessStep, type StateValue } from './flows';
import { MoneyGuide } from './money-guide';

/** The open flow lives in the URL hash (e.g. /process#affiliate), so each flow can be linked to. */
const subscribeHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const useHash = () => useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => '');


const MONEY_TAB = 'money';

export function ProcessBoard() {
  const hash = useHash();
  // #money opens the Money and fees guide instead of a flow.
  const showMoney = hash === MONEY_TAB;
  const flow = FLOWS.find((f) => f.id === hash) ?? FLOWS[0];
  const flowId = showMoney ? MONEY_TAB : flow.id;
  return (
    <>
      <PageHeader
        title="How the platform works"
        description="Each process from start to finish, across every role: who does what, and what the platform does next. Previews show each person’s real screen with example data."
      />

      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Processes">
        {FLOWS.map((f) => (
          <a
            key={f.id}
            href={`#${f.id}`}
            role="tab"
            aria-selected={f.id === flowId}
            className={cx('rounded-full px-4 py-2 text-sm font-semibold transition-colors', f.id === flowId ? 'bg-ink text-white' : 'bg-white text-ink-2 ring-[1.5px] ring-line ring-inset hover:bg-peach')}
          >
            {f.label}
            <span className={cx('ml-1.5 tabular-nums', f.id === flowId ? 'text-peach/80' : 'text-ink-3')}>· {f.steps.length}</span>
          </a>
        ))}
        <a
          href={`#${MONEY_TAB}`}
          role="tab"
          aria-selected={showMoney}
          className={cx('rounded-full px-4 py-2 text-sm font-semibold transition-colors', showMoney ? 'bg-ink text-white' : 'bg-sun-soft text-ink ring-[1.5px] ring-sun/50 ring-inset hover:bg-sun-soft/70')}
        >
          ฿ Money &amp; fees
        </a>
      </div>

      {showMoney ? <MoneyGuide /> : (
      <div key={flow.id}>
        <h2 className="font-display text-3xl font-bold tracking-tight">{flow.title}</h2>
        <p className="mt-1 mb-6 max-w-3xl text-ink-2">{flow.summary}</p>

        <Overview flow={flow} />

        <ol className="relative mt-10 space-y-8 before:absolute before:top-6 before:bottom-6 before:left-[19px] before:w-[3px] before:rounded-full before:bg-line">
          {flow.steps.map((step, i) => <Step key={step.title} n={i + 1} step={step} trackers={flow.trackers} />)}
        </ol>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold tracking-tight md:text-[28px]">When things go differently</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {flow.branches.map((b) => (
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
      </div>
      )}
    </>
  );
}

/** All steps at a glance, coloured by who does them. Each one jumps to its step. */
function Overview({ flow }: { flow: Flow }) {
  return (
    <Card className="py-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Who</span>
        {(Object.keys(ACTORS) as Actor[]).filter((a) => flow.steps.some((st) => st.actor === a)).map((a) => (
          <span key={a} className="flex items-center gap-1.5 font-semibold">
            <span className={cx('size-2.5 rounded-full', ACTORS[a].dot)} />
            {ACTORS[a].label}
          </span>
        ))}
      </div>
      <ol className="mt-4 flex flex-wrap items-center gap-2">
        {flow.steps.map((s, i) => (
          <li key={s.title} className="flex items-center gap-2">
            {i > 0 && <span className="text-ink-3" aria-hidden>→</span>}
            <button
              type="button"
              onClick={() => document.getElementById(`step-${i + 1}`)?.scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-3.5 pl-1.5 text-sm font-medium ring-[1.5px] ring-line ring-inset hover:bg-peach"
            >
              <span className={cx('flex size-6 items-center justify-center rounded-full text-xs font-bold', ACTORS[s.actor].dot, s.actor === 'affiliate' ? 'text-ink' : 'text-white')}>{i + 1}</span>
              {s.title}
            </button>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Step({ n, step, trackers }: { n: number; step: ProcessStep; trackers: string[] }) {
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
          {trackers.map((t) => (
            <div key={t} className="contents">
              <dt className="text-ink-3">{t}</dt>
              <dd><State value={step.state?.[t]} /></dd>
            </div>
          ))}
        </dl>
      </Card>
      <div>
        <LivePreview src={previewSrc(src, step.as)} title={step.title} />
        {!step.path.includes('{productId}') && (
          <div className="mt-2 text-right">
            <Link href={step.path.split('?')[0]} className="text-sm font-semibold text-brand hover:underline">Open page →</Link>
          </div>
        )}
      </div>
    </li>
  );
}

function State({ value }: { value?: StateValue }) {
  if (value === undefined) return <span className="text-ink-3">not yet</span>;
  if (typeof value === 'string') return <span className="font-display text-base font-bold tabular-nums">{value}</span>;
  return <StatusBadge status={value.status} label={value.label} />;
}
