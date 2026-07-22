/**
 * Prisma seed entry point.
 * Run via:  yarn db:seed
 *
 * Loads .env (same source of truth as prisma.config.ts)
 * then runs all seeders sequentially.
 */
import { runSeeder } from './seeds'

runSeeder().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
