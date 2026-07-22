import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import {
  PrismaErrorCode,
  RETRYABLE_TRANSACTION_ERROR_CODES,
} from 'src/shared/constants/prisma-error-codes'
import type { ApiError, ApiFieldError } from 'src/shared/types/api'
import { getMiddlewareStatus } from 'src/shared/utils/middleware-error.util'
import { isPrismaErrorWithCode } from 'src/shared/utils/prisma-error.util'

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = 'An unexpected error occurred. Please try again later.'
    let errors: ApiFieldError[] | undefined

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      const body = exception.getResponse()

      if (typeof body === 'object' && body !== null && 'errors' in body) {
        // Structured field-level errors from ZodValidationPipe
        const b = body as Record<string, unknown>
        message = (b['message'] as string | undefined) ?? 'Validation failed.'
        errors = b['errors'] as ApiFieldError[]
      } else {
        message =
          typeof body === 'string'
            ? body
            : ((body as { message?: string }).message ?? exception.message)
      }
    } else if (
      isPrismaErrorWithCode(exception, RETRYABLE_TRANSACTION_ERROR_CODES)
    ) {
      status = HttpStatus.CONFLICT
      message = 'The request conflicted with a concurrent change. Please retry.'
    } else if (
      isPrismaErrorWithCode(exception, [
        PrismaErrorCode.TransactionStartTimeout,
      ])
    ) {
      status = HttpStatus.SERVICE_UNAVAILABLE
      message =
        'The server is temporarily unable to process the request due to high load. Please try again shortly.'
    } else if (
      isPrismaErrorWithCode(exception, [PrismaErrorCode.ValueTooLong])
    ) {
      status = HttpStatus.BAD_REQUEST
      message = 'One or more fields exceed the maximum allowed length.'
    } else {
      const middlewareStatus = getMiddlewareStatus(exception)
      if (middlewareStatus !== undefined) {
        status = middlewareStatus
        message =
          (exception as { message?: string }).message ?? 'Request failed.'
      } else {
        this.logger.error(
          `Unhandled exception on ${request.method} ${request.url}`,
          exception instanceof Error ? exception.stack : String(exception)
        )
      }
    }

    const responseBody: ApiError = {
      message,
      errors: errors ?? [{ message }],
    }

    response.status(status).json(responseBody)
  }
}
