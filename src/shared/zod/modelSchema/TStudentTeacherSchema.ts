import { z } from 'zod';
import { MStudentWithRelationsSchema } from './MStudentSchema'
import type { MStudentWithRelations } from './MStudentSchema'
import { MTeacherWithRelationsSchema } from './MTeacherSchema'
import type { MTeacherWithRelations } from './MTeacherSchema'

/////////////////////////////////////////
// T STUDENT TEACHER SCHEMA
/////////////////////////////////////////

export const TStudentTeacherSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  teacherId: z.string(),
  createdAt: z.date(),
})

export type TStudentTeacher = z.infer<typeof TStudentTeacherSchema>

/////////////////////////////////////////
// T STUDENT TEACHER RELATION SCHEMA
/////////////////////////////////////////

export type TStudentTeacherRelations = {
  student: MStudentWithRelations;
  teacher: MTeacherWithRelations;
};

export type TStudentTeacherWithRelations = z.infer<typeof TStudentTeacherSchema> & TStudentTeacherRelations

export const TStudentTeacherWithRelationsSchema: z.ZodType<TStudentTeacherWithRelations> = TStudentTeacherSchema.merge(z.object({
  student: z.lazy(() => MStudentWithRelationsSchema),
  teacher: z.lazy(() => MTeacherWithRelationsSchema),
}))

export default TStudentTeacherSchema;
