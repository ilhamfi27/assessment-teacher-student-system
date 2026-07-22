export enum PrismaErrorCode {
  /** Unique constraint violation — e.g. lost a concurrent upsert race. */
  UniqueConstraintViolation = 'P2002',
  /** Write conflict or deadlock — Prisma's own "retry the transaction" signal. */
  WriteConflictOrDeadlock = 'P2034',
  /** Couldn't acquire a pool connection to start a transaction in time —
   * genuine resource exhaustion, not a lost race. */
  TransactionStartTimeout = 'P2028',
  /** A value was too long for its column — should be caught by Zod's
   * `.max()` at the input boundary first; this is a safety net. */
  ValueTooLong = 'P2000',
}

export const RETRYABLE_TRANSACTION_ERROR_CODES = [
  PrismaErrorCode.UniqueConstraintViolation,
  PrismaErrorCode.WriteConflictOrDeadlock,
]
