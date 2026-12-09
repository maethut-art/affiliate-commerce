'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Pill navigation between sibling pages. Items with `exact` only match their own path. */
export function SubNav({ items }: { items: { href: string; label: string; exact?: boolean }[] }) {
  const pathname = usePathname();
  return (
    <nav className="mb-8 flex flex-wrap gap-2">
      {items.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active ? 'bg-ink text-white' : 'bg-white text-ink-2 ring-[1.5px] ring-line ring-inset hover:bg-peach'}`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
