'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Avatar, Badge, Button, Card, ErrorText, Loading, PageHeader, cx } from '@/components/ui';
import { useHydrated } from '@/hooks/use-hydrated';
import { api } from '@/lib/api';
import type { AuthResult, Product, User } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { type CodeChanges, DEMO_ACCOUNTS, type DemoAccount, type Journey, type JourneyStep, JOURNEYS, SHARED_FILES, touches } from './journeys';

const PREVIEW_WIDTH = 1280;
const PREVIEW_HEIGHT = 800;
const POLL_MS = 2000;
const DEMO_PASSWORD = 'password123';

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

/** Whether the signed-in user can see a step's page as intended. */
function canPreview(step: JourneyStep, user: User | null) {
  if (!step.as) return true;
  if (!user) return false;
  if (step.as === 'affiliate') return user.email === DEMO_ACCOUNTS.affiliate.email;
  return user.role === { buyer: 'BUYER', seller: 'SELLER', admin: 'ADMIN' }[step.as];
}

/** Every journey step a changed file belongs to. */
function stepsTouchedBy(path: string) {
  return JOURNEYS.flatMap((j) => j.steps.map((s, i) => ({ journey: j, step: s, n: i + 1 }))).filter((x) => touches(path, x.step.files));
}

export function JourneyBoard() {
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const setAuth = useAuth((s) => s.setAuth);
  const logout = useAuth((s) => s.logout);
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

  const switchTo = useMutation({
    mutationFn: (account: DemoAccount) => api<AuthResult>('/auth/login', { body: { email: DEMO_ACCOUNTS[account].email, password: DEMO_PASSWORD } }),
    onSuccess: (r) => {
      qc.clear();
      setAuth(r.accessToken, r.user);
    },
  });
  const asGuest = () => {
    logout();
    qc.clear();
  };

  if (!hydrated) return <Loading />;

  const journey = JOURNEYS.find((j) => j.id === journeyId)!;
  const productId = products.data?.[0]?.id;
  const data = changes.data ?? null;
  const changedIn = (step: JourneyStep) => (data?.files ?? []).filter((f) => touches(f.path, step.files));

  return (
    <>
      <PageHeader
        title="Platform journeys"
        description="The real pages, live. Save a file and the previews update — steps whose code you’re editing light up."
        actions={<Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>Reload previews</Button>}
      />

      <ViewingAs user={user} pending={switchTo.isPending} error={switchTo.error} onSwitch={(a) => switchTo.mutate(a)} onGuest={asGuest} />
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
            locked={!canPreview(step, user)}
            changed={changedIn(step)}
            now={data?.now ?? 0}
            frameKey={`${user?.id ?? 'guest'}-${reloadKey}`}
            switching={switchTo.isPending}
            onSwitch={() => step.as && switchTo.mutate(step.as)}
          />
        ))}
      </ol>
    </>
  );
}

function ViewingAs({ user, pending, error, onSwitch, onGuest }: {
  user: User | null; pending: boolean; error: unknown; onSwitch: (a: DemoAccount) => void; onGuest: () => void;
}) {
  return (
    <Card className="flex flex-wrap items-center gap-4 py-4">
      <div className="flex items-center gap-3">
        {user ? <Avatar name={user.name} tone="brand" /> : <span className="flex size-10 items-center justify-center rounded-full bg-peach text-sm font-bold text-ink-3">?</span>}
        <div>
          <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Previews show the app as</div>
          <div className="font-semibold">{user ? `${user.name} · ${user.role.toLowerCase()}` : 'Guest (not logged in)'}</div>
        </div>
      </div>
      <div className="ml-auto flex flex-wrap gap-2">
        {(Object.keys(DEMO_ACCOUNTS) as DemoAccount[]).map((a) => (
          <Button key={a} variant={user?.email === DEMO_ACCOUNTS[a].email ? 'primary' : 'secondary'} disabled={pending} onClick={() => onSwitch(a)}>
            {DEMO_ACCOUNTS[a].label}
          </Button>
        ))}
        <Button variant={user ? 'ghost' : 'primary'} disabled={pending} onClick={onGuest}>Guest</Button>
      </div>
      <p className="w-full text-xs text-ink-3">Switching logs this browser in as that demo account (password “{DEMO_PASSWORD}”), so it also changes who you are in other tabs.</p>
      {!!error && <div className="w-full"><ErrorText error={error} /></div>}
    </Card>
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

function StepCard({ n, step, src, locked, changed, now, frameKey, switching, onSwitch }: {
  n: number; step: JourneyStep; src: string | null; locked: boolean; changed: CodeChanges['files'];
  now: number; frameKey: string; switching: boolean; onSwitch: () => void;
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
          {step.as && <Badge tone="teal">as {DEMO_ACCOUNTS[step.as].label.toLowerCase()}</Badge>}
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
        ) : locked ? (
          <PreviewMessage>
            <p>This page is seen by the <span className="font-semibold text-ink">{DEMO_ACCOUNTS[step.as!].label.toLowerCase()}</span>.</p>
            <Button className="mt-3" disabled={switching} onClick={onSwitch}>View as {DEMO_ACCOUNTS[step.as!].label.toLowerCase()}</Button>
          </PreviewMessage>
        ) : (
          <LivePreview key={frameKey} src={src} title={step.title} />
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

/** The real page at desktop size, scaled down to fit. Read-only: use “Open page” to interact. */
function LivePreview({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / PREVIEW_WIDTH));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
      <iframe
        src={src}
        title={`Live preview: ${title}`}
        loading="lazy"
        tabIndex={-1}
        className="pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white"
        style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, transform: `scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}
      />
    </div>
  );
}
