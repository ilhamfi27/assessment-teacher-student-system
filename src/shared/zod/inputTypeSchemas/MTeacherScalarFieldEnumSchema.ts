import { z } from 'zod';

export const MTeacherScalarFieldEnumSchema = z.enum(['id','email','name','createdAt','updatedAt']);

export default MTeacherScalarFieldEnumSchema;
