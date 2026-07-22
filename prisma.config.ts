// prisma.config.ts — used by the Prisma CLI (migrate, studio, generate).
//
// All env vars are sourced from .env — the single source of truth
// for development. Copy .env.example to .env and fill in your local values
// before running any migration commands.
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

import { DEFAULT_MYSQL_PORT } from './src/shared/constants/network'

// Resolve path relative to this file so it works regardless of CWD.
const thisDir = dirname(fileURLToPath(import.meta.url))
config({ path: join(thisDir, '.env') })

// e2e tests run migrations against a separate schema — layer .env.test on top so
// `NODE_ENV=test prisma migrate deploy` targets it instead of the dev database.
if (process.env.NODE_ENV === 'test') {
  config({ path: join(thisDir, '.env.test'), override: true })
}

/**
 * Constructs a MySQL connection URL from the individual DATABASE_* vars
 * defined in .env. Falls back to DATABASE_URL if already set.
 */
function buildDatabaseUrl(): string {
  const {
    DATABASE_HOST,
    DATABASE_PORT,
    DATABASE_NAME,
    DATABASE_USERNAME,
    DATABASE_PASSWORD,
  } = process.env

  if (
    DATABASE_HOST &&
    DATABASE_NAME &&
    DATABASE_USERNAME &&
    DATABASE_PASSWORD
  ) {
    const port = DATABASE_PORT ?? String(DEFAULT_MYSQL_PORT)
    return `mysql://${DATABASE_USERNAME}:${encodeURIComponent(DATABASE_PASSWORD)}@${DATABASE_HOST}:${port}/${DATABASE_NAME}`
  }

  // Fallback: allow a pre-built DATABASE_URL if someone provides it directly.
  return process.env.DATABASE_URL ?? ''
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: buildDatabaseUrl(),
  },
})
