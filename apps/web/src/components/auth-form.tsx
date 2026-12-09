'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import type { AuthResult, Role } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { Button, ErrorText, Field, Input, cx } from './ui';

const HOME: Record<Role, string> = { ADMIN: '/admin', SELLER: '/seller/products', BUYER: '/' };
const DEMO = ['buyer', 'seller', 'affiliate', 'admin'];
const ROLES = [
  { value: 'BUYER' as const, title: 'I want to shop', body: 'Buy, and earn by sharing links', image: '/illustrations/buyer.jpg' },
  { value: 'SELLER' as const, title: 'I want to sell', body: 'Open a shop for your products', image: '/illustrations/seller.jpg' },
];

/** Only same-site paths are allowed as a post-login destination. */
const safeNext = (next: string | null) => (next && next.startsWith('/') && !next.startsWith('//') ? next : null);

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const qc = useQueryClient();
  const setAuth = useAuth((s) => s.setAuth);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'BUYER' as Role });
  const [showPw, setShowPw] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const withNext = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

  const submit = useMutation({
    mutationFn: (body: object) => api<AuthResult>(`/auth/${mode}`, { body }),
    onSuccess: (r) => {
      qc.clear();
      setAuth(r.accessToken, r.user);
      router.push(next ?? HOME[r.user.role]);
    },
  });

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[32px] border border-line bg-white shadow-soft md:grid-cols-2">
      <div className="relative hidden bg-peach md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mode === 'login' ? '/illustrations/hero.jpg' : '/illustrations/affiliate.jpg'} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-6 bottom-6 rounded-3xl bg-white/90 p-5 backdrop-blur">
          <p className="font-display text-2xl font-bold">{mode === 'login' ? 'Welcome back!' : 'Come on in ✿'}</p>
          <p className="mt-1 text-sm text-ink-2">Little finds from local makers — and a little extra for sharing them.</p>
        </div>
      </div>

      <div className="p-7 md:p-10">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{mode === 'login' ? 'Log in' : 'Create your account'}</h1>
        <p className="mt-2 text-ink-2">
          {mode === 'login' ? (
            <>New here? <Link href={withNext('/register')} className="font-semibold text-brand hover:underline">Sign up free</Link></>
          ) : (
            <>Have an account? <Link href={withNext('/login')} className="font-semibold text-brand hover:underline">Log in</Link></>
          )}
        </p>

        <form
          className="mt-7 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit.mutate(mode === 'login' ? { email: form.email, password: form.password } : form);
          }}
        >
          {mode === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
                {ROLES.map((r) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.role === r.value}
                    key={r.value}
                    onClick={() => setForm({ ...form, role: r.value })}
                    className={cx(
                      'rounded-3xl p-3 text-left transition',
                      form.role === r.value ? 'bg-brand-soft ring-2 ring-brand' : 'ring-[1.5px] ring-line hover:bg-peach',
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.image} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                    <div className="mt-2.5 font-semibold">{r.title}</div>
                    <div className="text-xs text-ink-3">{r.body}</div>
                  </button>
                ))}
              </div>
              <Field label="Your name"><Input required value={form.name} onChange={set('name')} autoComplete="name" /></Field>
            </>
          )}
          <Field label="Email"><Input type="email" required value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" /></Field>
          <Field label="Password" hint={mode === 'register' ? 'At least 8 characters' : undefined}>
            <div className="relative">
              <Input
                type={showPw ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : undefined}
                value={form.password}
                onChange={set('password')}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="pr-20"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute inset-y-0 right-3 my-auto h-8 rounded-full px-3 text-xs font-semibold text-brand hover:bg-brand-soft"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>
          <ErrorText error={submit.error} />
          <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
            {submit.isPending ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </Button>
        </form>

        {mode === 'login' && (
          <div className="mt-8 rounded-3xl bg-cream p-5">
            <p className="text-sm text-ink-2">
              Try a demo account <span className="text-ink-3">(password <span className="font-mono">password123</span>)</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO.map((d) => (
                <button
                  key={d}
                  type="button"
                  className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold capitalize ring-[1.5px] ring-line ring-inset hover:bg-peach"
                  onClick={() => setForm({ ...form, email: `${d}@demo.test`, password: 'password123' })}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
