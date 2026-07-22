import { HttpStatus } from '@nestjs/common'

/**
 * Node/Express middleware errors (e.g. body-parser's PayloadTooLargeError)
 * aren't NestJS HttpExceptions but do carry a valid client-error status.
 */
export function getMiddlewareStatus(exception: unknown): number | undefined {
  if (typeof exception !== 'object' || exception === null) return undefined
  const candidate = exception as { status?: unknown; statusCode?: unknown }
  const status = candidate.status ?? candidate.statusCode
  return typeof status === 'number' &&
    status >= HttpStatus.BAD_REQUEST &&
    status < HttpStatus.INTERNAL_SERVER_ERROR
    ? status
    : undefined
}
