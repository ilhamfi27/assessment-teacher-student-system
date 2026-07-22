import { NodeEnv } from 'src/shared/constants/env'
import {
  DEFAULT_APP_PORT,
  DEFAULT_MYSQL_PORT,
} from 'src/shared/constants/network'
import { z } from 'zod'

const EnvSchema = z
  .object({
    NODE_ENV: z
      .enum([NodeEnv.Development, NodeEnv.Production, NodeEnv.Test])
      .default(NodeEnv.Development),
    PORT: z.coerce.number().int().positive().default(DEFAULT_APP_PORT),
    DATABASE_HOST: z.string().min(1, 'DATABASE_HOST is required'),
    DATABASE_PORT: z.coerce
      .number()
      .int()
      .positive()
      .default(DEFAULT_MYSQL_PORT),
    DATABASE_NAME: z.string().min(1, 'DATABASE_NAME is required'),
    DATABASE_USERNAME: z.string().min(1, 'DATABASE_USERNAME is required'),
    DATABASE_PASSWORD: z.string().min(1, 'DATABASE_PASSWORD is required'),
    DATABASE_DEBUG: z.string().default('false'),
  })
  .transform((env) => ({
    ...env,
    DATABASE_URL: `mysql://${env.DATABASE_USERNAME}:${encodeURIComponent(env.DATABASE_PASSWORD)}@${env.DATABASE_HOST}:${env.DATABASE_PORT}/${env.DATABASE_NAME}`,
  }))

export type Env = z.infer<typeof EnvSchema>

/**
 * Called by ConfigModule at startup. Throws a descriptive error and kills the
 * process if any required environment variable is missing or invalid.
 *
 * Also writes DATABASE_URL back to process.env so that packages that read it
 * directly (e.g. src/shared/kit/db Prisma singleton) receive the constructed value.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = EnvSchema.safeParse(config)
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
      .join('\n')
    throw new Error(`Environment validation failed:\n${formatted}`)
  }
  // Stamp the constructed URL so Prisma singleton (lazy-initialised) picks it up.
  process.env.DATABASE_URL = result.data.DATABASE_URL
  return result.data
}
