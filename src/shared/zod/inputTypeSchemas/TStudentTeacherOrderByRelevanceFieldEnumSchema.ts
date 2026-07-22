import { z } from 'zod';

export const TStudentTeacherOrderByRelevanceFieldEnumSchema = z.enum(['id','studentId','teacherId']);

export default TStudentTeacherOrderByRelevanceFieldEnumSchema;
