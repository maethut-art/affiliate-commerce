'use client';

import Link from 'next/link';
import { useEffect, type ButtonHTMLAttributes, type ComponentProps, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ---------- buttons ----------
type Variant = 'primary' | 'secondary' | 'soft' | 'danger' | 'ghost';
type Size = 'md' | 'lg';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark disabled:bg-brand/45',
  secondary: 'bg-white text-ink ring-[1.5px] ring-line-strong ring-inset hover:bg-peach disabled:text-ink-3',
  soft: 'bg-brand-soft text-brand hover:bg-brand-line/60 disabled:opacity-50',
  danger: 'bg-white text-danger ring-[1.5px] ring-danger-line ring-inset hover:bg-danger-soft disabled:opacity-50',
  ghost: 'text-ink-2 hover:bg-peach',
};
const SIZES: Record<Size, string> = { md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };
const buttonCls = (variant: Variant, size: Size, className?: string) =>
  cx(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    VARIANTS[variant], SIZES[size], className,
  );

export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button {...props} className={buttonCls(variant, size, className)} />;
}

export function ButtonLink({ variant = 'primary', size = 'md', className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link {...props} className={buttonCls(variant, size, className)} />;
}

// ---------- layout ----------
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-3xl border border-line bg-white p-6 shadow-soft', className)}>{children}</div>;
}

export function PageHeader({ title, description, actions, image }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; image?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-6">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="size-20 rounded-3xl object-cover md:size-24" />
      )}
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink md:text-5xl">{title}</h1>
        {description && <p className="mt-2 text-base text-ink-2 md:text-[17px]">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function SectionTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <h2 className="font-display text-2xl font-bold tracking-tight md:text-[28px]">{children}</h2>
      {actions}
    </div>
  );
}

// ---------- forms ----------
/** Label + control + hint. With `error`, the control turns red and the message replaces the hint. */
export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="group/field block" data-invalid={error ? '' : undefined}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs font-semibold text-danger" aria-live="polite">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-ink-3">{hint}</span>
      )}
    </label>
  );
}

const inputCls =
  'w-full rounded-2xl border-[1.5px] border-line-strong bg-white px-4 py-3 text-[15px] text-ink placeholder:text-ink-3/80 focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none disabled:bg-peach group-data-invalid/field:border-danger group-data-invalid/field:bg-danger-soft/40 group-data-invalid/field:focus:ring-danger/15';
export const Input = (props: InputHTMLAttributes<HTMLInputElement>) => <input {...props} className={cx(inputCls, props.className)} />;
export const Select = (props: SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} className={cx(inputCls, props.className)} />;
export const Textarea = (props: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} className={cx(inputCls, props.className)} />;

/** − qty + control, clamped to [1, max]. */
export function Stepper({ value, max, onChange, size = 'lg' }: { value: number; max: number; onChange: (n: number) => void; size?: 'md' | 'lg' }) {
  const b = size === 'lg' ? 'size-9 text-lg' : 'size-7 text-base';
  return (
    <div className="inline-flex items-center gap-3 rounded-full p-1.5 ring-[1.5px] ring-line-strong ring-inset">
      <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)} className={cx(b, 'rounded-full bg-peach font-semibold hover:bg-brand-soft disabled:opacity-40')}>−</button>
      <span className="min-w-5 text-center font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)} className={cx(b, 'rounded-full bg-peach font-semibold hover:bg-brand-soft disabled:opacity-40')}>+</button>
    </div>
  );
}

// ---------- status ----------
const TONES = {
  sun: 'bg-sun-soft text-sun-ink',
  olive: 'bg-olive-soft text-olive',
  teal: 'bg-teal-soft text-teal',
  brand: 'bg-brand-soft text-brand',
  red: 'bg-danger-soft text-danger',
  gray: 'bg-peach text-ink-2',
};
export type Tone = keyof typeof TONES;
const STATUS: Record<string, [Tone, string]> = {
  PENDING: ['sun', 'Pending'], APPROVED: ['olive', 'Approved'], REJECTED: ['red', 'Rejected'], SUSPENDED: ['gray', 'Suspended'],
  PAID: ['teal', 'Paid'], SHIPPED: ['brand', 'On the way'], COMPLETED: ['olive', 'Completed'], CANCELLED: ['red', 'Cancelled'],
  SCHEDULED: ['sun', 'Scheduled'], RUNNING: ['olive', 'Running'], ENDED: ['gray', 'Ended'],
};
export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', TONES[tone])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const [tone, text] = STATUS[status] ?? ['gray', status];
  return <Badge tone={tone}>{label ?? text}</Badge>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-3xl border border-line bg-white px-5 py-4 shadow-soft">
      <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{label}</div>
      <div className="mt-1 font-display text-2xl font-bold tabular-nums md:text-3xl">{value}</div>
      {hint && <div className="mt-0.5 text-[13px] text-ink-2">{hint}</div>}
    </div>
  );
}

/** Horizontal step tracker. `done` = number of finished steps; the next one is highlighted as current. */
export function ProgressSteps({ steps, done }: { steps: string[]; done: number }) {
  return (
    <ol className="flex items-center gap-3">
      {steps.map((s, i) => {
        const state = i < done ? 'done' : i === done ? 'now' : 'todo';
        return (
          <li key={s} className={cx('flex items-center gap-3', i > 0 && 'flex-1')}>
            {i > 0 && <span className={cx('h-[3px] flex-1 rounded-full', i <= done ? 'bg-brand' : 'bg-line')} aria-hidden />}
            <span className="flex items-center gap-2">
              <span className={cx('flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                state === 'done' && 'bg-brand text-white', state === 'now' && 'bg-sun-soft text-sun-ink ring-2 ring-sun', state === 'todo' && 'bg-peach text-ink-3')}>
                {state === 'done' ? <CheckIcon /> : i + 1}
              </span>
              <span className={cx('text-sm whitespace-nowrap', state === 'done' && 'font-semibold', state === 'now' && 'font-semibold text-sun-ink', state === 'todo' && 'text-ink-3')}>{s}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export const CheckIcon = ({ className = 'size-4' }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden>
    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Avatar({ name, tone = 'sun', size = 'md' }: { name: string; tone?: 'sun' | 'brand' | 'teal'; size?: 'sm' | 'md' }) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const t = { sun: 'bg-sun-soft text-sun-ink', brand: 'bg-brand-soft text-brand', teal: 'bg-teal-soft text-teal' }[tone];
  return <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-bold', t, size === 'sm' ? 'size-8 text-[11px]' : 'size-10 text-[13px]')}>{initials}</span>;
}

// ---------- feedback ----------
export function Empty({ children, image }: { children: ReactNode; image?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-line-strong bg-white/60 px-6 py-12 text-center text-ink-2">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="size-28 rounded-full object-cover" />
      )}
      <div>{children}</div>
    </div>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{error instanceof Error ? error.message : String(error)}</p>;
}

export const Loading = ({ label = 'Loading…' }: { label?: string }) => <p className="animate-pulse py-10 text-center text-sm font-medium text-ink-3">{label}</p>;

// ---------- data ----------
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-line bg-white shadow-soft">
      <table className="w-full text-left text-[15px]">
        <thead className="bg-peach text-xs font-semibold tracking-wide text-ink-3 uppercase">
          <tr>{head.map((h, i) => <th key={i} className="px-5 py-3.5 whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <td className={cx('px-5 py-4 align-middle', className)}>{children}</td>
);

/** Pill filter / tab row. */
export function Tabs<V extends string>({ items, value, onChange }: { items: { value: V; label: string; count?: number }[]; value: V; onChange: (v: V) => void }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2" role="tablist">
      {items.map((i) => (
        <button
          key={i.value}
          role="tab"
          aria-selected={value === i.value}
          onClick={() => onChange(i.value)}
          className={cx('rounded-full px-4 py-2 text-sm font-medium transition-colors', value === i.value ? 'bg-ink text-white' : 'bg-white text-ink-2 ring-[1.5px] ring-line ring-inset hover:bg-peach')}
        >
          {i.label}
          {i.count !== undefined && <span className={cx('ml-1.5 tabular-nums', value === i.value ? 'text-peach/80' : 'text-ink-3')}>· {i.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="font-semibold text-brand hover:underline">{children}</Link>;
}

// ---------- dialog ----------
/** Modal confirm dialog. Closes on Escape and on backdrop click. */
export function Dialog({ open, title, children, onClose }: { open: boolean; title: ReactNode; children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button aria-label="Close" className="absolute inset-0 bg-ink/45" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-lg rounded-[28px] bg-white p-7 text-left shadow-pop">
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
