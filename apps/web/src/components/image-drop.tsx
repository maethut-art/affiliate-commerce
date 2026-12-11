'use client';

import { useRef, useState } from 'react';
import { Button, cx } from './ui';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // what we accept from the user's disk, before shrinking
const MAX_SIDE = 1000; // longest side after shrinking, in px
const QUALITY = 0.82;

/** Shrinks an image file in the browser and returns it as a JPEG base64 data URL (what the API stores). */
async function toDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not read this image.');
  ctx.fillStyle = '#fff'; // transparent PNGs get a white background in JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', QUALITY);
}

/** Drag-and-drop (or click to choose) product photo. `value` is a data URL, an http(s) URL, or '' for none. */
export function ImageDrop({ value, onChange }: { value: string; onChange: (dataUrl: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const take = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!ACCEPT.includes(file.type)) return setError('Please use a JPG, PNG or WebP image.');
    if (file.size > MAX_FILE_BYTES) return setError('That image is over 10 MB. Please pick a smaller one.');
    setBusy(true);
    try {
      onChange(await toDataUrl(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read this image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Photo</span>
      <div
        role="button"
        tabIndex={0}
        aria-label={value ? 'Replace product photo' : 'Add product photo'}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
        className={cx(
          'relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          over ? 'border-brand bg-brand-soft' : 'border-line-strong bg-cream hover:bg-peach',
        )}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Product photo preview" className="absolute inset-0 size-full object-cover" />
            {over && <div className="absolute inset-0 flex items-center justify-center bg-brand/70 font-semibold text-white">Drop to replace</div>}
          </>
        ) : (
          <div className="px-6 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-white text-2xl text-brand shadow-soft" aria-hidden>↑</div>
            <p className="mt-3 font-semibold">{busy ? 'Preparing photo…' : over ? 'Drop it here!' : 'Drag a photo here'}</p>
            <p className="mt-1 text-sm text-ink-3">or <span className="font-semibold text-brand">click to choose</span> · JPG, PNG or WebP, up to 10 MB</p>
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT.join(',')}
        className="hidden"
        onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }}
      />
      {value && (
        <div className="mt-2 flex gap-2">
          <Button type="button" variant="secondary" onClick={() => input.current?.click()}>Replace</Button>
          <Button type="button" variant="ghost" onClick={() => onChange('')}>Remove</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
