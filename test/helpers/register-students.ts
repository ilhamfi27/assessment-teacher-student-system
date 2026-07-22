import { INestApplication } from '@nestjs/common'
import request from 'supertest'

/** Registers students to a teacher via the real HTTP endpoint — used to seed
 * data for e2e specs that don't test /register itself. */
export async function registerStudents(
  app: INestApplication,
  teacher: string,
  students: string[]
): Promise<void> {
  await request(app.getHttpServer())
    .post('/api/register')
    .send({ teacher, students })
    .expect(204)
}
