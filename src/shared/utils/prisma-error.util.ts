import { Prisma } from '@prisma/client'

/** True if `error` is a Prisma known-request error with one of `codes`. */
export function isPrismaErrorWithCode(
  error: unknown,
  codes: readonly string[]
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    codes.includes(error.code)
  )
}
