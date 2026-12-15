'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, PageHeader, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { DEMO_ACCOUNTS, PREVIEW_PARAM } from '@/lib/preview';
import type { Product } from '@/lib/types';
import { type CodeChanges, type Journey, type JourneyStep, JOURNEYS, SHARED_FILES, touches } from './journeys';

const PREVIEW_WIDTH = 1280;
const PREVIEW_HEIGHT = 800;
const POLL_MS = 2000;

/** "just now" / "40s ago" / "3 min ago" / "2 h ago", from the server's clock so it matches file times. */
function ago(at: number | null, now: number) {
  if (at === null) return 'deleted';
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86_400)} d ago`;
}

const shortPath = (p: string) => p.replace(/^apps\/(web|api)\/src\//, '$1/');

/** The page as the step's account sees it, signed in inside the preview only (see lib/preview.ts). */
const previewSrc = (path: string, step: JourneyStep) => `${path}${path.includes('?') ? '&' : '?'}${PREVIEW_PARAM}=${step.as ?? 'guest'}`;

/** Every journey step a changed file belongs to. */
function stepsTouchedBy(path: string) {
  return JOURNEYS.flatMap((j) => j.steps.map((s, i) => ({ journey: j, step: s, n: i + 1 }))).filter((x) => touches(path, x.step.files));
}

export function JourneyBoard() {
  const [journeyId, setJourneyId] = useState<Journey['id']>('shopper');
  const [reloadKey, setReloadKey] = useState(0);

  const products = useQuery({ queryKey: ['products', '', ''], queryFn: () => api<Product[]>('/products?') });
  const changes = useQuery({
    queryKey: ['journey', 'changes'],
    queryFn: async () => {
      const res = await fetch('/journey/changes', { cache: 'no-store' });
      return res.ok ? ((await res.json()) as CodeChanges) : null;
    },
    refetchInterval: POLL_MS,
    retry: false,
  });


  const journey = JOURNEYS.find((j) => j.id === journeyId)!;
  const productId = products.data?.[0]?.id;
  const data = changes.data ?? null;
  const changedIn = (step: JourneyStep) => (data?.files ?? []).filter((f) => touches(f.path, step.files));

  return (
    <>
      <PageHeader
        title="Platform journeys"
        description="The real pages, live, each shown as the account that uses it. Save a file and the previews update — steps whose code you’re editing light up."
        actions={<Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>Reload previews</Button>}
      />

      <LiveChanges changes={data} loading={changes.isPending} />

      <div className="mt-10 mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Journeys">
        {JOURNEYS.map((j) => {
          const editing = j.steps.some((s) => changedIn(s).length > 0);
          return (
            <button
              key={j.id}
              role="tab"
              aria-selected={j.id === journeyId}
              onClick={() => setJourneyId(j.id)}
              className={cx('flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors', j.id === journeyId ? 'bg-ink text-white' : 'bg-white text-ink-2 ring-[1.5px] ring-line ring-inset hover:bg-peach')}
            >
              {j.label}
              <span className={cx('tabular-nums', j.id === journeyId ? 'text-peach/80' : 'text-ink-3')}>· {j.steps.length}</span>
              {editing && <span className="size-2 animate-pulse rounded-full bg-sun" title="Code in this journey is being edited" />}
            </button>
          );
        })}
      </div>

      <div className="mb-8 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={journey.image} alt="" className="size-16 rounded-2xl object-cover" />
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight">{journey.label} journey</h2>
          <p className="text-ink-2">{journey.who}</p>
        </div>
      </div>

      <ol className="relative space-y-6 before:absolute before:top-6 before:bottom-6 before:left-[19px] before:w-[3px] before:rounded-full before:bg-line">
        {journey.steps.map((step, i) => (
          <StepCard
            key={`${journey.id}-${i}`}
            n={i + 1}
            step={step}
            src={step.path.includes('{productId}') ? (productId ? step.path.replace('{productId}', productId) : null) : step.path}
            changed={changedIn(step)}
            now={data?.now ?? 0}
            frameKey={String(reloadKey)}
          />
        ))}
      </ol>
    </>
  );
}

const STATUS_TONE = { modified: 'sun', added: 'olive', untracked: 'olive', renamed: 'teal', deleted: 'red' } as const;

function LiveChanges({ changes, loading }: { changes: CodeChanges | null; loading: boolean }) {
  if (loading) return null;
  if (!changes) {
    return (
      <Card className="mt-6 bg-peach py-4 text-sm text-ink-2">
        Live code tracking is available when the web app runs in development (<code className="font-mono">npm run dev:web</code>). The previews below still show the real pages.
      </Card>
    );
  }
  const { files, commits, now, branch } = changes;
  return (
    <Card className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="relative flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-olive opacity-60" />
          <span className="relative inline-flex size-3 rounded-full bg-olive" />
        </span>
        <h2 className="font-display text-xl font-bold">Live code changes</h2>
        <span className="rounded-lg bg-cream px-2 py-1 font-mono text-xs">{branch}</span>
        <span className="text-sm text-ink-3">Checks every {POLL_MS / 1000}s</span>
      </div>

      {files.length === 0 ? (
        <p className="mt-3 text-sm text-ink-2">No uncommitted changes. Edit a page and it shows up here — and on its journey step — within a few seconds.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {files.slice(0, 10).map((f) => {
            const steps = stepsTouchedBy(f.path);
            const shared = touches(f.path, SHARED_FILES);
            return (
              <li key={f.path} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 text-sm">
                <Badge tone={STATUS_TONE[f.status]}>{f.status}</Badge>
                <span className="min-w-0 font-mono text-xs break-all">{shortPath(f.path)}</span>
                <span className={cx('text-xs', f.modifiedAt !== null && now - f.modifiedAt < 60_000 ? 'font-semibold text-sun-ink' : 'text-ink-3')}>{ago(f.modifiedAt, now)}</span>
                <span className="ml-auto flex flex-wrap gap-1.5">
                  {shared && <Badge tone="brand">Shared · every page</Badge>}
                  {steps.map((x) => <Badge key={`${x.journey.id}-${x.n}`} tone="gray">{x.journey.label} {x.n}</Badge>)}
                  {!shared && steps.length === 0 && <span className="text-xs text-ink-3">not on a journey</span>}
                </span>
              </li>
            );
          })}
          {files.length > 10 && <li className="py-2.5 text-sm text-ink-3">…and {files.length - 10} more</li>}
        </ul>
      )}

      {commits.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink-2">Recent commits</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {commits.map((c) => {
              const journeys = JOURNEYS.filter((j) => c.files.some((f) => j.steps.some((s) => touches(f, s.files))));
              return (
                <li key={c.hash} className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-cream px-2 py-0.5 font-mono text-xs">{c.hash}</span>
                  <span className="min-w-0 flex-1">{c.subject}</span>
                  {journeys.map((j) => <Badge key={j.id} tone="gray">{j.label}</Badge>)}
                  <span className="text-xs text-ink-3">{c.when}</span>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </Card>
  );
}

function StepCard({ n, step, src, changed, now, frameKey }: {
  n: number; step: JourneyStep; src: string | null; changed: CodeChanges['files']; now: number; frameKey: string;
}) {
  const latest = changed.reduce<number | null>((m, f) => (f.modifiedAt !== null && (m === null || f.modifiedAt > m) ? f.modifiedAt : m), null);
  const hot = latest !== null && now - latest < 60_000;
  return (
    <li className="relative grid gap-5 pl-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <span className={cx('absolute top-4 left-0 flex size-10 items-center justify-center rounded-full font-display text-lg font-bold ring-4 ring-cream', changed.length ? 'bg-sun text-ink' : 'bg-brand text-white')}>{n}</span>
      <Card className={cx('h-fit', changed.length > 0 && 'ring-2 ring-sun')}>
        <h3 className="font-display text-xl font-bold">{step.title}</h3>
        <p className="mt-1 text-ink-2">{step.body}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-lg bg-cream px-2 py-1 font-mono text-xs">{step.path.replace('{productId}', ':id')}</span>
<Badge tone="teal">{step.as ? `as ${DEMO_ACCOUNTS[step.as].label.toLowerCase()} · ${DEMO_ACCOUNTS[step.as].email}` : 'as a guest'}</Badge>
        </div>
        {changed.length > 0 && (
          <div className="mt-4 rounded-2xl bg-sun-soft p-3 text-sm text-sun-ink">
            <div className="flex items-center gap-2 font-semibold">
              {hot && <span className="size-2 animate-pulse rounded-full bg-sun-ink" />}
              Code changed {ago(latest, now)}
            </div>
            <ul className="mt-1.5 space-y-0.5 font-mono text-xs break-all">
              {changed.slice(0, 4).map((f) => <li key={f.path}>{shortPath(f.path)}</li>)}
              {changed.length > 4 && <li>…and {changed.length - 4} more</li>}
            </ul>
          </div>
        )}
      </Card>
      <div>
        {!src ? (
          <PreviewMessage>No products yet, so there’s nothing to show for this step.</PreviewMessage>
        ) : (
          <LivePreview key={frameKey} src={previewSrc(src, step)} title={step.title} />
        )}
        {src && (
          <div className="mt-2 text-right">
            <Link href={src} className="text-sm font-semibold text-brand hover:underline">Open page →</Link>
          </div>
        )}
      </div>
    </li>
  );
}

function PreviewMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-line-strong bg-white/60 p-6 text-center text-ink-2">
      {children}
    </div>
  );
}

/**
 * Previews load a couple at a time: in development every page pulls many script chunks, and
 * loading all of them at once can stall the browser's connections to the dev server.
 */
const MAX_LOADING = 2;
let loadingCount = 0;
const waiting: (() => void)[] = [];
function takeTurn(start: () => void) {
  if (loadingCount < MAX_LOADING) {
    loadingCount++;
    start();
  } else waiting.push(start);
  return () => {
    const i = waiting.indexOf(start);
    if (i >= 0) waiting.splice(i, 1);
  };
}
function endTurn() {
  const next = waiting.shift();
  if (next) next();
  else loadingCount--;
}

/** The real page at desktop size, scaled down to fit. Read-only: use “Open page” to interact. */
function LivePreview({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const finishTurn = useRef<() => void>(() => {});
  const [scale, setScale] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / PREVIEW_WIDTH));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let holding = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    finishTurn.current = () => {
      if (!holding) return;
      holding = false;
      clearTimeout(timer);
      endTurn();
    };
    const cancel = takeTurn(() => {
      holding = true;
      setStarted(true);
      timer = setTimeout(() => finishTurn.current(), 15_000); // never hold the queue forever
    });
    return () => {
      cancel();
      finishTurn.current();
    };
  }, []);

  return (
    <div ref={box} className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
      {started ? (
        <iframe
          src={src}
          title={`Live preview: ${title}`}
          tabIndex={-1}
          onLoad={() => finishTurn.current()}
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white"
          style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, transform: `scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}
        />
      ) : (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-3">Waiting to load…</p>
      )}
    </div>
  );
}
