import { z } from 'zod';

export const TStudentTeacherScalarFieldEnumSchema = z.enum(['id','studentId','teacherId','createdAt']);

export default TStudentTeacherScalarFieldEnumSchema;
