import { z } from 'zod';

export const MStudentScalarFieldEnumSchema = z.enum(['id','email','name','suspendedAt','createdAt','updatedAt']);

export default MStudentScalarFieldEnumSchema;
