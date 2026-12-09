'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useHydrated } from '@/hooks/use-hydrated';
import type { Role } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { useCart } from '@/stores/cart';
import { Avatar } from './ui';

const LINKS: { href: string; label: string; roles?: Role[] }[] = [
  { href: '/', label: 'Shop' },
  { href: '/orders', label: 'My orders', roles: ['BUYER', 'SELLER'] },
  { href: '/affiliate', label: 'Earn with links', roles: ['BUYER', 'SELLER'] },
  { href: '/seller/products', label: 'Seller center', roles: ['SELLER'] },
  { href: '/admin', label: 'Admin', roles: ['ADMIN'] },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const cartCount = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));

  const visible = LINKS.filter((l) => !l.roles || (hydrated && user && l.roles.includes(user.role)));
  const isActive = (href: string) => (href === '/' ? pathname === '/' || pathname.startsWith('/products') : pathname.startsWith(href.split('/').slice(0, 2).join('/')));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-8 px-5 md:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="affiliate.commerce home">
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand font-display text-xl font-extrabold text-white">a</span>
          <span className="hidden font-display text-xl font-bold sm:inline">
            affiliate<span className="text-brand">.commerce</span>
          </span>
        </Link>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {visible.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3.5 py-2 text-[15px] font-medium whitespace-nowrap transition-colors ${isActive(l.href) ? 'bg-peach text-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          {hydrated && user?.role !== 'ADMIN' && (
            <Link href="/cart" className="flex items-center gap-2 rounded-full py-1.5 pr-1.5 pl-4 font-semibold ring-[1.5px] ring-line ring-inset hover:bg-peach">
              Bag
              <span className={`flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${cartCount > 0 ? 'bg-brand text-white' : 'bg-peach text-ink-3'}`}>{cartCount}</span>
            </Link>
          )}
          {hydrated && user ? (
            <>
              <span className="flex items-center gap-2" title={`${user.name} · ${user.role.toLowerCase()}`}>
                <Avatar name={user.name} />
              </span>
              <button
                className="rounded-full px-3 py-2 font-medium text-ink-2 hover:bg-peach"
                onClick={() => {
                  logout();
                  queryClient.clear();
                  router.push('/');
                }}
              >
                Log out
              </button>
            </>
          ) : hydrated ? (
            <>
              <Link href="/login" className="rounded-full px-3.5 py-2 font-semibold text-ink-2 hover:bg-peach">Log in</Link>
              <Link href="/register" className="rounded-full bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark">Sign up</Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
