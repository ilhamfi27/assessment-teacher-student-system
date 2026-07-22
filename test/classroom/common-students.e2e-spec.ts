import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'

import { MAX_TEACHERS_PER_COMMON_STUDENTS_QUERY } from '../../src/shared/constants/classroom'
import { cleanDatabase } from '../helpers/clean-database'
import { createTestApp } from '../helpers/create-test-app'
import { registerStudents } from '../helpers/register-students'

describe('GET /api/common-students (e2e)', () => {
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

  it('returns all students of a single teacher', async () => {
    await registerStudents(app, 'ken@gmail.com', [
      'common1@gmail.com',
      'common2@gmail.com',
      'onlyken@gmail.com',
    ])

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: 'ken@gmail.com' })
      .expect(200)

    expect([...response.body.students].sort()).toEqual(
      ['common1@gmail.com', 'common2@gmail.com', 'onlyken@gmail.com'].sort()
    )
  })

  it('returns the intersection for two teachers with partial overlap', async () => {
    await registerStudents(app, 'ken@gmail.com', [
      'common@gmail.com',
      'onlyken@gmail.com',
    ])
    await registerStudents(app, 'joe@gmail.com', [
      'common@gmail.com',
      'onlyjoe@gmail.com',
    ])

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['ken@gmail.com', 'joe@gmail.com'] })
      .expect(200)

    expect(response.body.students).toEqual(['common@gmail.com'])
  })

  it('returns the full intersection across three teachers', async () => {
    await registerStudents(app, 'ken@gmail.com', [
      'common@gmail.com',
      'a@gmail.com',
    ])
    await registerStudents(app, 'joe@gmail.com', [
      'common@gmail.com',
      'b@gmail.com',
    ])
    await registerStudents(app, 'mary@gmail.com', ['common@gmail.com'])

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['ken@gmail.com', 'joe@gmail.com', 'mary@gmail.com'] })
      .expect(200)

    expect(response.body.students).toEqual(['common@gmail.com'])
  })

  it('returns empty for an unknown teacher', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: 'ghost@gmail.com' })
      .expect(200)

    expect(response.body.students).toEqual([])
  })

  it('returns empty when one of several teachers is unknown', async () => {
    await registerStudents(app, 'ken@gmail.com', ['s@gmail.com'])

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['ken@gmail.com', 'ghost@gmail.com'] })
      .expect(200)

    expect(response.body.students).toEqual([])
  })

  it('treats a duplicated teacher email the same as requesting it once (regression)', async () => {
    await registerStudents(app, 'ken@gmail.com', [
      's1@gmail.com',
      's2@gmail.com',
    ])

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['ken@gmail.com', 'ken@gmail.com'] })
      .expect(200)

    expect([...response.body.students].sort()).toEqual(
      ['s1@gmail.com', 's2@gmail.com'].sort()
    )
  })

  it('still includes a suspended student (suspension does not filter common-students)', async () => {
    await registerStudents(app, 'ken@gmail.com', ['suspended@gmail.com'])
    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'suspended@gmail.com' })
      .expect(204)

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: 'ken@gmail.com' })
      .expect(200)

    expect(response.body.students).toEqual(['suspended@gmail.com'])
  })

  it('rejects a request missing the teacher param', async () => {
    await request(app.getHttpServer()).get('/api/common-students').expect(400)
  })

  it('rejects a malformed email within the teacher list', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['ken@gmail.com', 'not-an-email'] })
      .expect(400)

    expect(response.body.errors[0].field).toContain('teacher')
  })

  it('rejects a teacher list over the max size', async () => {
    const teachers = Array.from(
      { length: MAX_TEACHERS_PER_COMMON_STUDENTS_QUERY + 1 },
      (_, i) => `t${i}@gmail.com`
    )
    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: teachers })
      .expect(400)

    expect(response.body.errors[0].field).toBe('teacher')
  })

  it('handles a student registered to many teachers correctly', async () => {
    const teacherEmails = Array.from(
      { length: 10 },
      (_, i) => `multi${i}@gmail.com`
    )
    for (const teacher of teacherEmails) {
      await registerStudents(app, teacher, ['popular@gmail.com'])
    }

    const response = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: teacherEmails })
      .expect(200)

    expect(response.body.students).toEqual(['popular@gmail.com'])
  })
})
