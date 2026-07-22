import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { config } from 'dotenv'

const thisDir = dirname(fileURLToPath(import.meta.url))
config({ path: join(thisDir, '../../.env') })

function createClient(): PrismaClient {
  const DATABASE_USERNAME = process.env.DATABASE_USERNAME
  const DATABASE_PASSWORD = process.env.DATABASE_PASSWORD
  const DATABASE_HOST = process.env.DATABASE_HOST
  const DATABASE_PORT = process.env.DATABASE_PORT
  const DATABASE_NAME = process.env.DATABASE_NAME
  const connectionString = `postgresql://${DATABASE_USERNAME}:${encodeURIComponent(DATABASE_PASSWORD + '')}@${DATABASE_HOST}:${DATABASE_PORT}/${DATABASE_NAME}`
  if (!connectionString) {
    throw new Error('Database Configuration is not set. Ensure .env exists.')
  }
  const adapter = new PrismaPg({ connectionString })
  return new PrismaClient({ adapter })
}

export async function runSeeder(): Promise<void> {
  const prisma = createClient()

  try {
    console.log('running seeder')
  } finally {
    await prisma.$disconnect()
  }
}
