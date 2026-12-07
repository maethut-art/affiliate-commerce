'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useHydrated } from '@/hooks/use-hydrated';
import type { Role } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { useCart } from '@/stores/cart';

const LINKS: { href: string; label: string; roles?: Role[] }[] = [
  { href: '/', label: 'Shop' },
  { href: '/orders', label: 'My orders', roles: ['BUYER', 'SELLER'] },
  { href: '/affiliate', label: 'Affiliate', roles: ['BUYER', 'SELLER'] },
  { href: '/seller/products', label: 'Seller center', roles: ['SELLER'] },
  { href: '/admin/affiliates', label: 'Admin', roles: ['ADMIN'] },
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
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href.split('/').slice(0, 2).join('/')));

  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Link href="/" className="font-semibold tracking-tight">
          affiliate<span className="text-emerald-700">.commerce</span>
        </Link>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {visible.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap ${isActive(l.href) ? 'bg-stone-100 font-medium text-stone-900' : 'text-stone-600 hover:text-stone-900'}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          {hydrated && user?.role !== 'ADMIN' && (
            <Link href="/cart" className="relative rounded-md px-2.5 py-1.5 text-stone-700 hover:bg-stone-100">
              Cart
              {cartCount > 0 && (
                <span className="ml-1 rounded-full bg-emerald-700 px-1.5 py-0.5 text-xs font-medium text-white tabular-nums">{cartCount}</span>
              )}
            </Link>
          )}
          {hydrated && user ? (
            <>
              <span className="hidden text-stone-500 sm:inline">
                {user.name} · <span className="text-xs tracking-wide uppercase">{user.role}</span>
              </span>
              <button
                className="rounded-md px-2.5 py-1.5 text-stone-600 hover:bg-stone-100"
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
              <Link href="/login" className="rounded-md px-2.5 py-1.5 text-stone-700 hover:bg-stone-100">Log in</Link>
              <Link href="/register" className="rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800">Sign up</Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
