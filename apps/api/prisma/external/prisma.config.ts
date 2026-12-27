import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, env } from 'prisma/config';

// Prisma 7 no longer auto-loads .env for config files, so do it here. Absent in
// Docker, where the vars come from compose instead.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

// CLI-only config for the EXTERNAL database (used by `prisma generate` / `prisma db pull`).
// The running app never reads this file — it builds its own connection via the
// @prisma/adapter-pg adapter in ExternalDbService, from the same EXTERNAL_DATABASE_URL var.
export default defineConfig({
  schema: './schema.prisma',
  datasource: {
    url: env('EXTERNAL_DATABASE_URL'),
  },
});
