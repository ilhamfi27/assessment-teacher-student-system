import type { Prisma } from '@prisma/client'
import type { PrismaClient } from 'src/shared/db/client'

/** Either the real client or the transactional proxy Prisma hands to a
 * `$transaction` callback — lets a repository method work the same way
 * whether it's called standalone or as part of a larger transaction. */
export type Db = PrismaClient | Prisma.TransactionClient
