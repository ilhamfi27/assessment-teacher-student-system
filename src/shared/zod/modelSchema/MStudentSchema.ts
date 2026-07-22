import { z } from 'zod';
import { TStudentTeacherWithRelationsSchema } from './TStudentTeacherSchema'
import type { TStudentTeacherWithRelations } from './TStudentTeacherSchema'

/////////////////////////////////////////
// M STUDENT SCHEMA
/////////////////////////////////////////

export const MStudentSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  suspendedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

export type MStudent = z.infer<typeof MStudentSchema>

/////////////////////////////////////////
// M STUDENT RELATION SCHEMA
/////////////////////////////////////////

export type MStudentRelations = {
  registrations: TStudentTeacherWithRelations[];
};

export type MStudentWithRelations = z.infer<typeof MStudentSchema> & MStudentRelations

export const MStudentWithRelationsSchema: z.ZodType<MStudentWithRelations> = MStudentSchema.merge(z.object({
  registrations: z.lazy(() => TStudentTeacherWithRelationsSchema).array(),
}))

export default MStudentSchema;
