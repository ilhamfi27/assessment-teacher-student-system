import { createZodDto } from 'nestjs-zod'
import {
  MAX_EMAIL_LENGTH,
  MAX_NOTIFICATION_LENGTH,
  MAX_STUDENTS_PER_REGISTRATION,
  MAX_TEACHERS_PER_COMMON_STUDENTS_QUERY,
} from 'src/shared/constants/classroom'
import { z } from 'zod'

const emailSchema = z.email().max(MAX_EMAIL_LENGTH)

export const RegisterRequestSchema = z.object({
  teacher: emailSchema,
  students: z.array(emailSchema).min(1).max(MAX_STUDENTS_PER_REGISTRATION),
})
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>
export class RegisterDto extends createZodDto(RegisterRequestSchema) {}

export const CommonStudentsQuerySchema = z
  .object({
    teacher: z.union([
      emailSchema,
      z.array(emailSchema).min(1).max(MAX_TEACHERS_PER_COMMON_STUDENTS_QUERY),
    ]),
  })
  .transform(({ teacher }) => ({
    teachers: Array.isArray(teacher) ? teacher : [teacher],
  }))
export type CommonStudentsQuery = z.infer<typeof CommonStudentsQuerySchema>
export class CommonStudentsQueryDto extends createZodDto(
  CommonStudentsQuerySchema
) {}

export const CommonStudentsResponseSchema = z.object({
  students: z.array(emailSchema),
})
export type CommonStudentsResponse = z.infer<
  typeof CommonStudentsResponseSchema
>
export class CommonStudentsResponseDto extends createZodDto(
  CommonStudentsResponseSchema
) {}

export const SuspendRequestSchema = z.object({
  student: emailSchema,
})
export type SuspendRequest = z.infer<typeof SuspendRequestSchema>
export class SuspendDto extends createZodDto(SuspendRequestSchema) {}

export const RetrieveForNotificationsRequestSchema = z.object({
  teacher: emailSchema,
  notification: z.string().min(1).max(MAX_NOTIFICATION_LENGTH),
})
export type RetrieveForNotificationsRequest = z.infer<
  typeof RetrieveForNotificationsRequestSchema
>
export class RetrieveForNotificationsDto extends createZodDto(
  RetrieveForNotificationsRequestSchema
) {}

export const RetrieveForNotificationsResponseSchema = z.object({
  recipients: z.array(emailSchema),
})
export type RetrieveForNotificationsResponse = z.infer<
  typeof RetrieveForNotificationsResponseSchema
>
export class RetrieveForNotificationsResponseDto extends createZodDto(
  RetrieveForNotificationsResponseSchema
) {}
