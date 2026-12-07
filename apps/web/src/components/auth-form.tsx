'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import type { AuthResult, Role } from '@/lib/types';
import { useAuth } from '@/stores/auth';
import { Button, Card, ErrorText, Field, Input } from './ui';

const HOME: Record<Role, string> = { ADMIN: '/admin/affiliates', SELLER: '/seller/products', BUYER: '/' };
const DEMO = ['buyer', 'seller', 'affiliate', 'admin'];

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const qc = useQueryClient();
  const setAuth = useAuth((s) => s.setAuth);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'BUYER' as Role });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = useMutation({
    mutationFn: (body: object) => api<AuthResult>(`/auth/${mode}`, { body }),
    onSuccess: (r) => {
      qc.clear();
      setAuth(r.accessToken, r.user);
      router.push(HOME[r.user.role]);
    },
  });

  return (
    <Card className="mx-auto w-full max-w-sm">
      <h1 className="text-xl font-semibold">{mode === 'login' ? 'Log in' : 'Create an account'}</h1>
      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit.mutate(mode === 'login' ? { email: form.email, password: form.password } : form);
        }}
      >
        {mode === 'register' && (
          <>
            <Field label="Name"><Input required value={form.name} onChange={set('name')} /></Field>
            <Field label="I want to" hint="Anyone can apply to the affiliate program after signing up.">
              <div className="flex gap-2">
                {(['BUYER', 'SELLER'] as const).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setForm({ ...form, role: r })}
                    className={`flex-1 rounded-md px-3 py-2 text-sm ring-1 ${form.role === r ? 'bg-emerald-50 font-medium text-emerald-900 ring-emerald-600' : 'ring-stone-300 hover:bg-stone-50'}`}
                  >
                    {r === 'BUYER' ? 'Shop' : 'Sell'}
                  </button>
                ))}
              </div>
            </Field>
          </>
        )}
        <Field label="Email"><Input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password" hint={mode === 'register' ? 'At least 8 characters' : undefined}>
          <Input type="password" required minLength={mode === 'register' ? 8 : undefined} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </Field>
        <ErrorText error={submit.error} />
        <Button type="submit" className="w-full" disabled={submit.isPending}>
          {submit.isPending ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        {mode === 'login' ? (
          <>No account? <Link href="/register" className="font-medium text-emerald-700 hover:underline">Sign up</Link></>
        ) : (
          <>Have an account? <Link href="/login" className="font-medium text-emerald-700 hover:underline">Log in</Link></>
        )}
      </p>
      {mode === 'login' && (
        <div className="mt-5 border-t border-stone-100 pt-4">
          <p className="mb-2 text-xs text-stone-500">Demo accounts (password <span className="font-mono">password123</span>)</p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO.map((d) => (
              <button
                key={d}
                type="button"
                className="rounded bg-stone-100 px-2 py-1 font-mono text-xs text-stone-700 hover:bg-stone-200"
                onClick={() => setForm({ ...form, email: `${d}@demo.test`, password: 'password123' })}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
