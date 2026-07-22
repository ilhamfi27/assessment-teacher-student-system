import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Prisma } from '@prisma/client'
import { NodeEnv } from 'src/shared/constants/env'
import { getPrisma, PrismaClient } from 'src/shared/db/client'
import {
  formatPrismaQueryLog,
  type PrismaQueryEvent,
} from 'src/shared/utils/query.util'

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client: PrismaClient
  private readonly logger = new Logger(PrismaService.name)

  constructor(private readonly config: ConfigService) {
    // getPrisma() is lazy — DATABASE_URL is available here because ConfigModule
    // (with validateEnv) is initialised before this provider in the module graph.
    this.client = getPrisma()
  }

  async onModuleInit(): Promise<void> {
    await this.client.$connect()
    const dbDebug =
      this.config.get<string>('DATABASE_DEBUG', 'false') === 'true'
    const isDevelopment =
      this.config.get<string>('NODE_ENV') === NodeEnv.Development

    if (isDevelopment && dbDebug) {
      // @ts-expect-error $on doesn't have proper types for 'query' event
      this.client.$on('query', (e: PrismaQueryEvent) => {
        this.logger.debug(formatPrismaQueryLog(e))
      })
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect()
  }

  /**
   * Runs `fn` inside a Prisma interactive transaction — every write made
   * through the `tx` client it receives commits or rolls back together.
   *
   * @example
   * await this.prisma.transaction(async (tx) => {
   *   const teacher = await this.upsertTeacher(email, tx)
   *   await this.linkStudentTeacher(studentId, teacher.id, tx)
   * })
   */
  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.client.$transaction(fn)
  }
}
