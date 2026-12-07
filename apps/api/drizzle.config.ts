import { defineConfig } from 'drizzle-kit';

// Each feature module owns its tables in entities/*.entity.ts
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/modules/*/entities/*.entity.ts',
  out: './drizzle',
});
