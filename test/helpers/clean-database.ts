import { getPrisma } from '../../src/shared/db/client'

/** Clears classroom tables in FK-safe order so e2e specs don't leak state. */
export async function cleanDatabase(): Promise<void> {
  const prisma = getPrisma()
  await prisma.tStudentTeacher.deleteMany()
  await prisma.mStudent.deleteMany()
  await prisma.mTeacher.deleteMany()
}
