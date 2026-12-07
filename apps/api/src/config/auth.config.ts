import { registerAs } from '@nestjs/config';

export const DEV_JWT_SECRET = 'dev-only-insecure-secret';

export const authConfig = registerAs('auth', () => ({
  // env.validation.ts already refuses a missing secret in production.
  jwtSecret: process.env.JWT_SECRET || DEV_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
}));
