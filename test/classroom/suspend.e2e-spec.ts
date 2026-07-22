import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'

import { getPrisma } from '../../src/shared/db/client'
import { cleanDatabase } from '../helpers/clean-database'
import { createTestApp } from '../helpers/create-test-app'
import { registerStudents } from '../helpers/register-students'

describe('POST /api/suspend (e2e)', () => {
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

  it('suspends a registered student', async () => {
    await registerStudents(app, 'ken@gmail.com', ['student@gmail.com'])

    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'student@gmail.com' })
      .expect(204)

    const student = await getPrisma().mStudent.findUnique({
      where: { email: 'student@gmail.com' },
    })
    expect(student?.suspendedAt).not.toBeNull()
  })

  it('is idempotent when suspending an already-suspended student', async () => {
    await registerStudents(app, 'ken@gmail.com', ['student@gmail.com'])

    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'student@gmail.com' })
      .expect(204)
    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'student@gmail.com' })
      .expect(204)

    const student = await getPrisma().mStudent.findUnique({
      where: { email: 'student@gmail.com' },
    })
    expect(student?.suspendedAt).not.toBeNull()
  })

  it('returns 404 for a student that does not exist', async () => {
    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'ghost@gmail.com' })
      .expect(404)
  })

  it('rejects an invalid email with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'not-an-email' })
      .expect(400)

    expect(response.body.errors[0].field).toBe('student')
  })

  it('rejects a request missing the student field', async () => {
    await request(app.getHttpServer()).post('/api/suspend').send({}).expect(400)
  })

  it('suspension persists across teachers (global student attribute, not registration-specific)', async () => {
    await registerStudents(app, 'ken@gmail.com', ['shared@gmail.com'])
    await registerStudents(app, 'joe@gmail.com', ['shared@gmail.com'])

    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'shared@gmail.com' })
      .expect(204)

    const student = await getPrisma().mStudent.findUnique({
      where: { email: 'shared@gmail.com' },
    })
    expect(student?.suspendedAt).not.toBeNull()
  })

  it('does not affect other students', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com', 'b@gmail.com'])

    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'a@gmail.com' })
      .expect(204)

    const other = await getPrisma().mStudent.findUnique({
      where: { email: 'b@gmail.com' },
    })
    expect(other?.suspendedAt).toBeNull()
  })
})
