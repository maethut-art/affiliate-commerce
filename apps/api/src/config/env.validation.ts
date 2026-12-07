import { z } from 'zod';

/** Every environment variable the API reads. Validated once at startup by ConfigModule. */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(0).max(65535).default(4000),
    WEB_ORIGIN: z.string().default('http://localhost:3000'),
    JWT_SECRET: z.string().min(1).optional(),
    JWT_EXPIRES_IN: z.string().default('7d'),
    DATABASE_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
    PGLITE_DIR: z.string().optional(),
    SEED_DEMO: z.enum(['true', 'false']).default('true'),
  })
  .refine((env) => env.NODE_ENV !== 'production' || !!env.JWT_SECRET, {
    message: 'JWT_SECRET must be set in production',
    path: ['JWT_SECRET'],
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
  }
  return result.data;
}
