import { z } from 'zod';
import { TStudentTeacherWithRelationsSchema } from './TStudentTeacherSchema'
import type { TStudentTeacherWithRelations } from './TStudentTeacherSchema'

/////////////////////////////////////////
// M TEACHER SCHEMA
/////////////////////////////////////////

export const MTeacherSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

export type MTeacher = z.infer<typeof MTeacherSchema>

/////////////////////////////////////////
// M TEACHER RELATION SCHEMA
/////////////////////////////////////////

export type MTeacherRelations = {
  registrations: TStudentTeacherWithRelations[];
};

export type MTeacherWithRelations = z.infer<typeof MTeacherSchema> & MTeacherRelations

export const MTeacherWithRelationsSchema: z.ZodType<MTeacherWithRelations> = MTeacherSchema.merge(z.object({
  registrations: z.lazy(() => TStudentTeacherWithRelationsSchema).array(),
}))

export default MTeacherSchema;
