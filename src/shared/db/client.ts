// Prisma 7 requires a driver adapter — no Rust engine.
// @prisma/client is generated into node_modules and hoisted by Yarn workspaces.
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '@prisma/client'
import { NodeEnv } from 'src/shared/constants/env'
import { DEFAULT_MYSQL_PORT } from 'src/shared/constants/network'

// Prevent multiple PrismaClient instances in development due to hot-reloading.
// In production a single instance is always created.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

function createPrismaClient(): PrismaClient {
  const {
    DATABASE_HOST,
    DATABASE_PORT,
    DATABASE_NAME,
    DATABASE_USERNAME,
    DATABASE_PASSWORD,
  } = process.env

  if (
    !DATABASE_HOST ||
    !DATABASE_NAME ||
    !DATABASE_USERNAME ||
    !DATABASE_PASSWORD
  ) {
    throw new Error('DATABASE_* environment variables are not set')
  }

  // @prisma/adapter-mariadb wraps the `mariadb` npm package — it takes a
  // mariadb.PoolConfig (or connection string in its own format) and builds its own
  // pool internally. It does NOT accept a pre-built mysql2 pool.
  const adapter = new PrismaMariaDb({
    host: DATABASE_HOST,
    port: Number(DATABASE_PORT) || DEFAULT_MYSQL_PORT,
    user: DATABASE_USERNAME,
    password: DATABASE_PASSWORD,
    database: DATABASE_NAME,
  })

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === NodeEnv.Development
        ? [
            { emit: 'event', level: 'query' },
            { emit: 'stdout', level: 'error' },
            { emit: 'stdout', level: 'warn' },
          ]
        : [{ emit: 'stdout', level: 'error' }],
  })
}

/**
 * Returns the shared PrismaClient singleton. Intentionally lazy — the client is
 * not created until first call so that environment variables (DATABASE_*) are
 * guaranteed to be populated before Prisma connects.
 *
 * In NestJS, call this inside onModuleInit / constructor, NOT at module scope.
 */
export function getPrisma(): PrismaClient {
  globalForPrisma.prisma ??= createPrismaClient()
  return globalForPrisma.prisma
}

// Explicit named re-export — avoids wildcard export * which ESLint's project
// service cannot reliably follow across package boundaries.
// Consumers needing model types (MUser, TUserSession, …) should import from
// src/shared/zod/modelSchema/* which are fully self-contained.
export type { PrismaClient } from '@prisma/client'
export { Prisma } from '@prisma/client'
