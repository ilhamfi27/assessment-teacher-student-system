import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common'
import type { ZodType } from 'zod'

/**
 * Validates incoming request body/params against a Zod schema.
 *
 * Two usage styles:
 *   1. Inline schema (legacy):  @Body(new ZodValidationPipe(RegisterSchema)) dto: RegisterDto
 *   2. DTO class (preferred):   @Body() dto: RegisterDto
 *      where RegisterDto extends createZodDto(RegisterSchema)
 *      and ZodValidationPipe is registered as a global pipe.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema?: ZodType) {}

  transform(value: unknown, metadata?: ArgumentMetadata): unknown {
    const schema =
      this.schema ??
      (metadata?.metatype as { schema?: ZodType } | undefined)?.schema
    if (!schema) return value
    const result = schema.safeParse(value)
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }))
      throw new BadRequestException({
        message: 'Validation failed',
        errors,
      })
    }
    return result.data
  }
}
