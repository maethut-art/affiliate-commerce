'use client';

import { type FormEvent, useState } from 'react';
import { ApiError } from './api';

/**
 * Form checks shown next to each field. The API runs the same checks (and the duplicate checks,
 * which only it can do), so these are for quick feedback, not security.
 */

export type Errors<K extends string> = Partial<Record<K, string>>;

/** Same limits as the API (apps/api/src/modules/products/products.constants.ts). */
export const MAX_PRICE_THB = 1_000_000;
export const MAX_STOCK = 100_000;

/** The first message whose condition is true, e.g. `firstError(!v && 'Required', v.length > 5 && 'Too long')`. */
export const firstError = (...checks: (string | false | null | undefined)[]) => checks.find((c): c is string => typeof c === 'string');

export const isBlank = (v: string) => v.trim() === '';
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isHttpUrl = (v: string) => {
  try {
    const url = new URL(v.trim());
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
  } catch {
    return false;
  }
};
export const isWholeNumber = (v: string) => /^\d+$/.test(v.trim());
/** A number with at most `places` digits after the decimal point. */
export const hasAtMostDecimals = (v: string, places: number) => new RegExp(`^\\d+(\\.\\d{1,${places}})?$`).test(v.trim());
/** Bank account numbers may be typed with spaces or dashes; only the digits are sent. */
export const digitsOnly = (v: string) => v.replace(/[\s-]/g, '');

/** Mirrors passwordSimilarityProblem in apps/api/src/modules/auth/auth.rules.ts. */
export function passwordSimilarityProblem(password: string, email: string, name: string): string | undefined {
  const pw = password.toLowerCase();
  const local = email.trim().toLowerCase().split('@')[0] ?? '';
  const words = name.trim().toLowerCase().split(/\s+/);
  if (pw === email.trim().toLowerCase()) return 'Password must not be the same as your email';
  if ([local, words.join(''), ...words].some((p) => p.length >= 3 && pw.includes(p))) {
    return 'Password must not contain your name or the first part of your email';
  }
  return undefined;
}

/**
 * Shows field errors after the first submit attempt, then updates them as the user types.
 * `serverCodes` maps API error codes (e.g. `email_taken`) to the field they belong to; such an
 * error is shown under that field until its value changes.
 */
export function useFormValidation<T extends Record<string, unknown>>(
  values: T,
  validate: (v: T) => Errors<keyof T & string>,
  serverCodes: Partial<Record<string, keyof T & string>> = {},
) {
  type K = keyof T & string;
  const [submitted, setSubmitted] = useState(false);
  const [server, setServer] = useState<{ field: K; message: string; value: unknown } | null>(null);

  const errors: Errors<K> = submitted ? validate(values) : {};
  if (server && values[server.field] === server.value && !errors[server.field]) errors[server.field] = server.message;

  const fieldFor = (err: unknown) => (err instanceof ApiError && err.code ? serverCodes[err.code] : undefined);

  return {
    errors,
    /** Call first in onSubmit. Returns true if the form can be sent; otherwise focuses the first wrong field. */
    check(e: FormEvent<HTMLFormElement>): boolean {
      setSubmitted(true);
      setServer(null);
      const found = validate(values);
      const first = (Object.keys(found) as K[]).find((k) => found[k]);
      if (!first) return true;
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return false;
    },
    /** Use as a mutation's onError: puts an API error that belongs to a field under that field. */
    onServerError(err: unknown) {
      const field = fieldFor(err);
      if (field && err instanceof Error) setServer({ field, message: err.message, value: values[field] });
    },
    /** The error to show at the bottom of the form: null when it is already shown under a field. */
    formError: (err: unknown) => (fieldFor(err) ? null : err),
  };
}
