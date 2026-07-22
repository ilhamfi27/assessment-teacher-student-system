import { execSync } from 'node:child_process'
import { config } from 'dotenv'
import { createConnection } from 'mysql2/promise'

/**
 * Jest globalSetup for e2e — runs once before any *.e2e-spec.ts file.
 * Ensures the dedicated test schema exists and is migrated, without touching
 * the dev database in .env.
 */
export default async function globalSetup(): Promise<void> {
  config({ path: '.env.test', override: true })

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
    throw new Error(
      '.env.test is missing required DATABASE_* variables — copy .env.test.example to .env.test'
    )
  }

  const connection = await createConnection({
    host: DATABASE_HOST,
    port: Number(DATABASE_PORT) || 3306,
    user: DATABASE_USERNAME,
    password: DATABASE_PASSWORD,
  })
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DATABASE_NAME}\``)
  await connection.end()

  execSync('yarn prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'test' },
  })
}
