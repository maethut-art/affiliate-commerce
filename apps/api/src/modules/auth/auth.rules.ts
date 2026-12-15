/**
 * Pure auth rules: no I/O, no framework. Unit-tested in auth.rules.spec.ts.
 * The web register form repeats this check (apps/web/src/lib/validation.ts) to show it before submit.
 */

/** Pieces of the account owner's identity that are too easy to guess as part of a password. */
function identityParts(email: string, name: string): string[] {
  const local = email.trim().toLowerCase().split('@')[0] ?? '';
  const words = name.trim().toLowerCase().split(/\s+/);
  const fullName = words.join('');
  return [local, fullName, ...words].filter((p) => p.length >= 3);
}

/** Returns why the password is too similar to the email or name, or null if it is fine. */
export function passwordSimilarityProblem(password: string, email: string, name: string): string | null {
  const pw = password.toLowerCase();
  if (pw === email.trim().toLowerCase()) return 'Password must not be the same as your email';
  if (identityParts(email, name).some((part) => pw.includes(part))) {
    return 'Password must not contain your name or the first part of your email';
  }
  return null;
}
