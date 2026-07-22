import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'

import {
  MAX_EMAIL_LENGTH,
  MAX_STUDENTS_PER_REGISTRATION,
} from '../../src/shared/constants/classroom'
import { getPrisma } from '../../src/shared/db/client'
import { cleanDatabase } from '../helpers/clean-database'
import { createTestApp } from '../helpers/create-test-app'

describe('POST /api/register (e2e)', () => {
  let app: INestApplication<App>

  beforeAll(async () => {
    app = await createTestApp()
  })

  afterAll(async () => {
    await app.close()
  })

  beforeEach(async () => {
    await cleanDatabase()
  })

  it('registers one or more students to a teacher', async () => {
    await request(app.getHttpServer())
      .post('/api/register')
      .send({
        teacher: 'teacherken@gmail.com',
        students: ['studentjon@gmail.com', 'studenthon@gmail.com'],
      })
      .expect(204)

    const prisma = getPrisma()
    const teacher = await prisma.mTeacher.findUnique({
      where: { email: 'teacherken@gmail.com' },
      include: { registrations: true },
    })
    expect(teacher).not.toBeNull()
    expect(teacher?.registrations).toHaveLength(2)
  })

  it('is idempotent when registering the same pair twice', async () => {
    const payload = {
      teacher: 'teacherken@gmail.com',
      students: ['studentjon@gmail.com'],
    }
    await request(app.getHttpServer())
      .post('/api/register')
      .send(payload)
      .expect(204)
    await request(app.getHttpServer())
      .post('/api/register')
      .send(payload)
      .expect(204)

    const links = await getPrisma().tStudentTeacher.findMany()
    expect(links).toHaveLength(1)
  })

  it('registers a mix of already-registered and new students in one call', async () => {
    await request(app.getHttpServer())
      .post('/api/register')
      .send({ teacher: 't@gmail.com', students: ['existing@gmail.com'] })
      .expect(204)

    await request(app.getHttpServer())
      .post('/api/register')
      .send({
        teacher: 't@gmail.com',
        students: ['existing@gmail.com', 'new@gmail.com'],
      })
      .expect(204)

    const links = await getPrisma().tStudentTeacher.findMany()
    expect(links).toHaveLength(2)
  })

  it('rejects an invalid request body with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/register')
      .send({ teacher: 'not-an-email', students: [] })
      .expect(400)

    expect(response.body.message).toBeDefined()
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'teacher' }),
        expect.objectContaining({ field: 'students' }),
      ])
    )
  })

  it('rejects a students array over the max size', async () => {
    const students = Array.from(
      { length: MAX_STUDENTS_PER_REGISTRATION + 1 },
      (_, i) => `s${i}@gmail.com`
    )
    const response = await request(app.getHttpServer())
      .post('/api/register')
      .send({ teacher: 't@gmail.com', students })
      .expect(400)

    expect(response.body.errors[0].field).toBe('students')
  })

  it('accepts exactly the max students array size', async () => {
    const students = Array.from(
      { length: MAX_STUDENTS_PER_REGISTRATION },
      (_, i) => `s${i}@gmail.com`
    )
    await request(app.getHttpServer())
      .post('/api/register')
      .send({ teacher: 't@gmail.com', students })
      .expect(204)
  })

  it('rejects an email over the max length', async () => {
    const longEmail = `${'a'.repeat(MAX_EMAIL_LENGTH - 5)}@x.com`
    expect(longEmail.length).toBe(MAX_EMAIL_LENGTH + 1)

    const response = await request(app.getHttpServer())
      .post('/api/register')
      .send({ teacher: longEmail, students: ['s@gmail.com'] })
      .expect(400)

    expect(response.body.errors[0].field).toBe('teacher')
  })

  it('accepts an email at exactly the max length', async () => {
    const email = `${'b'.repeat(MAX_EMAIL_LENGTH - 6)}@x.com`
    expect(email.length).toBe(MAX_EMAIL_LENGTH)

    await request(app.getHttpServer())
      .post('/api/register')
      .send({ teacher: email, students: ['s@gmail.com'] })
      .expect(204)
  })

  it('silently strips unexpected extra fields (mass-assignment safe)', async () => {
    await request(app.getHttpServer())
      .post('/api/register')
      .send({
        teacher: 'extrafield@gmail.com',
        students: ['ef@gmail.com'],
        isAdmin: true,
      })
      .expect(204)
  })

  it('rejects a malformed JSON body', async () => {
    await request(app.getHttpServer())
      .post('/api/register')
      .set('Content-Type', 'application/json')
      .send('{"teacher": "bad json')
      .expect(400)
  })

  it('handles 20 concurrent identical requests without a 5xx and without duplicating rows', async () => {
    const payload = {
      teacher: 'race@gmail.com',
      students: ['racestudent@gmail.com'],
    }

    const responses = await Promise.all(
      Array.from({ length: 20 }, () =>
        request(app.getHttpServer()).post('/api/register').send(payload)
      )
    )

    for (const response of responses) {
      expect([204, 409]).toContain(response.status)
    }

    const prisma = getPrisma()
    expect(await prisma.mTeacher.count()).toBe(1)
    expect(await prisma.mStudent.count()).toBe(1)
    expect(await prisma.tStudentTeacher.count()).toBe(1)
  })
})
