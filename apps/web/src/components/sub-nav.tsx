'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SubNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 border-b border-stone-200">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${pathname.startsWith(i.href) ? 'border-emerald-700 text-stone-900' : 'border-transparent text-stone-500 hover:text-stone-800'}`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
