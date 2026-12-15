'use client';

import { useEffect, useRef, useState } from 'react';
import { type DemoAccount, PREVIEW_PARAM } from '@/lib/preview';

/** A live preview of a real page, used by /journey and /process. */

const PREVIEW_WIDTH = 1280;
const PREVIEW_HEIGHT = 800;

/** The page as `as` sees it, with mock data, inside the preview only (see lib/preview.ts). */
export const previewSrc = (path: string, as?: DemoAccount) => `${path}${path.includes('?') ? '&' : '?'}${PREVIEW_PARAM}=${as ?? 'guest'}`;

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
export function LivePreview({ src, title }: { src: string; title: string }) {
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
