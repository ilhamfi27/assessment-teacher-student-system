import { INestApplication, ValidationPipe } from '@nestjs/common'
import cookieParser from 'cookie-parser'

import { API_PREFIX } from './shared/constants/http'
import { HttpExceptionFilter } from './shared/filters/http-exception.filter'
import { ZodValidationPipe } from './shared/pipes/zod-validation.pipe'

/**
 * Wires the request pipeline (prefix, pipes, filters) shared by the real server
 * (main.ts) and e2e tests, so tests exercise the same behavior as production instead of
 * Nest's untouched defaults. Controllers return response bodies as-is — no envelope.
 */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX)
  app.use(cookieParser())
  app.useGlobalPipes(
    new ZodValidationPipe(),
    new ValidationPipe({ transform: true })
  )
  app.useGlobalFilters(new HttpExceptionFilter())
}
