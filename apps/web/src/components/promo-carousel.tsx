'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { cx } from '@/components/ui';

export interface PromoSlide {
  id: string;
  /** Small label above the title, e.g. “✿ Handmade week”. */
  eyebrow: string;
  title: ReactNode;
  body: string;
  /** Buttons or links under the text. */
  actions: ReactNode;
  /** Picture on the right. Empty while it loads shows a soft placeholder. */
  image?: string;
  imageAlt?: string;
  /** Background, as Tailwind classes. */
  tone: string;
  /** Dark backgrounds get light text. */
  dark?: boolean;
}

/** How long each slide stays before the next one. */
const INTERVAL_MS = 3500;
/** Pixels a press must move sideways before it counts as a drag rather than a tap. */
const DRAG_START = 8;

/**
 * Advertising banner that moves to the next slide on its own.
 * Pauses while the pointer is over it or something in it has keyboard focus, and never moves on its own for people who ask for reduced motion.
 * By hand: drag it with a finger or the mouse (it follows, then snaps), swipe sideways on a trackpad, use the dots or ← → keys.
 * A drag never counts as a tap, so buttons inside only react to a real tap; up-and-down scrolling still scrolls the page.
 */
export function PromoCarousel({ slides, label = 'Promotions' }: { slides: PromoSlide[]; label?: string }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useReducedMotion();
  // Dragging: where the press started, how far it has moved, and whether it became a drag (moved past DRAG_START).
  const press = useRef<{ x: number; y: number; id: number; dragging: boolean } | null>(null);
  const [dragPx, setDragPx] = useState<number | null>(null);
  const justDragged = useRef(false);
  const lastWheel = useRef(0);
  const count = slides.length;
  const go = (i: number) => setIndex(((i % count) + count) % count);
  const playing = dragPx === null && !hovered && !focused && !reducedMotion && count > 1;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [playing, index, count]);

  if (count === 0) return null;
  const current = Math.min(index, count - 1);

  /** Ends a press: a drag past a fifth of the banner's width moves one slide, a shorter one springs back. */
  function endDrag(el: HTMLElement, x: number | null) {
    const p = press.current;
    press.current = null;
    if (!p?.dragging) return;
    const dx = x === null ? 0 : x - p.x;
    if (Math.abs(dx) > el.clientWidth * 0.2) go(current + (dx < 0 ? 1 : -1));
    // Swallow the click that may follow this release, then forget it (touch drags often send none).
    justDragged.current = x !== null;
    setTimeout(() => (justDragged.current = false), 0);
    setDragPx(null);
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className="relative overflow-hidden rounded-[32px]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(current - 1);
        if (e.key === 'ArrowRight') go(current + 1);
      }}
      onPointerDown={(e) => {
        if (count < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return;
        press.current = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false };
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p || p.id !== e.pointerId) return;
        const dx = e.clientX - p.x;
        if (!p.dragging) {
          // Mostly vertical: the visitor is scrolling the page, not the banner.
          if (Math.abs(e.clientY - p.y) > Math.abs(dx) && Math.abs(e.clientY - p.y) > DRAG_START) return void (press.current = null);
          if (Math.abs(dx) < DRAG_START) return;
          p.dragging = true;
          // Capture only once it is a drag, so a plain tap still reaches the button under it.
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        setDragPx(dx);
      }}
      onPointerUp={(e) => endDrag(e.currentTarget, e.clientX)}
      onPointerCancel={(e) => endDrag(e.currentTarget, null)}
      onClickCapture={(e) => {
        // The click that ends a drag must not open a link or press a button.
        if (justDragged.current) {
          e.preventDefault();
          e.stopPropagation();
          justDragged.current = false;
        }
      }}
      onWheel={(e) => {
        // Sideways trackpad swipe: one slide per gesture.
        if (Math.abs(e.deltaX) < 25 || Math.abs(e.deltaX) < Math.abs(e.deltaY) || e.timeStamp - lastWheel.current < 600) return;
        lastWheel.current = e.timeStamp;
        go(current + (e.deltaX > 0 ? 1 : -1));
      }}
    >
      <div
        className={cx('flex touch-pan-y select-none', dragPx === null ? 'transition-transform duration-500 ease-out motion-reduce:transition-none' : 'cursor-grabbing')}
        style={{ transform: `translateX(calc(${-current * 100}% + ${dragPx ?? 0}px))` }}
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== current}
            inert={i !== current}
            className={cx('grid w-full shrink-0 items-center gap-8 p-6 pb-14 md:grid-cols-[1.05fr_1fr] md:p-10 md:pb-14', s.tone, s.dark && 'text-white')}
          >
            <div>
              <span className={cx('inline-flex rounded-full px-3 py-1.5 text-[13px] font-semibold', s.dark ? 'bg-white/15 text-sun' : 'bg-white/80 text-brand')}>{s.eyebrow}</span>
              <h2 className="mt-5 font-display text-5xl leading-[1.02] font-extrabold tracking-tight md:text-7xl">{s.title}</h2>
              <p className={cx('mt-5 max-w-md text-[17px]', s.dark ? 'text-peach/85' : 'text-ink-2')}>{s.body}</p>
              <div className="mt-7 flex flex-wrap gap-3">{s.actions}</div>
            </div>
            {s.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.image} alt={s.imageAlt ?? ''} draggable={false} className="aspect-[16/10] w-full rounded-[28px] object-cover shadow-pop" />
            ) : (
              <div className="aspect-[16/10] w-full rounded-[28px] bg-white/40" aria-hidden />
            )}
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
          <div className="flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-2 shadow-soft">
            {slides.map((s, i) => (
              <button
                key={s.id}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === current}
                onClick={() => go(i)}
                className={cx('h-2 rounded-full transition-all', i === current ? 'w-6 bg-brand' : 'w-2 bg-ink/25 hover:bg-ink/50')}
              />
            ))}
          </div>
        </div>
      )}
      <p className="sr-only" aria-live={playing ? 'off' : 'polite'}>Slide {current + 1} of {count}</p>
    </section>
  );
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const subscribeReducedMotion = (onChange: () => void) => {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};

/** True when the visitor asked their system for less motion. */
function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}
