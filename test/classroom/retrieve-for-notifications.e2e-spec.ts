import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'

import { MAX_NOTIFICATION_LENGTH } from '../../src/shared/constants/classroom'
import { cleanDatabase } from '../helpers/clean-database'
import { createTestApp } from '../helpers/create-test-app'
import { registerStudents } from '../helpers/register-students'

describe('POST /api/retrieve-for-notifications (e2e)', () => {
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

  it('returns all registered students for a plain notification', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com', 'b@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'ken@gmail.com', notification: 'Hello students!' })
      .expect(200)

    expect([...response.body.recipients].sort()).toEqual(
      ['a@gmail.com', 'b@gmail.com'].sort()
    )
  })

  it('includes a mentioned student who is not registered to the teacher', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])
    await registerStudents(app, 'joe@gmail.com', ['mentioned@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({
        teacher: 'ken@gmail.com',
        notification: 'Hey everyone, @mentioned@gmail.com check this out',
      })
      .expect(200)

    expect([...response.body.recipients].sort()).toEqual(
      ['a@gmail.com', 'mentioned@gmail.com'].sort()
    )
  })

  it('excludes a suspended registered student', async () => {
    await registerStudents(app, 'ken@gmail.com', [
      'a@gmail.com',
      'suspended@gmail.com',
    ])
    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'suspended@gmail.com' })
      .expect(204)

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'ken@gmail.com', notification: 'Hello students!' })
      .expect(200)

    expect(response.body.recipients).toEqual(['a@gmail.com'])
  })

  it('excludes a suspended mentioned student', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])
    await registerStudents(app, 'joe@gmail.com', ['suspended@gmail.com'])
    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'suspended@gmail.com' })
      .expect(204)

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({
        teacher: 'ken@gmail.com',
        notification: 'Hey @suspended@gmail.com and everyone else',
      })
      .expect(200)

    expect(response.body.recipients).toEqual(['a@gmail.com'])
  })

  it('deduplicates a student who is both registered and mentioned', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'ken@gmail.com', notification: 'Hey @a@gmail.com!' })
      .expect(200)

    expect(response.body.recipients).toEqual(['a@gmail.com'])
  })

  it('silently ignores a mention that does not resolve to a known student', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'ken@gmail.com', notification: 'Hey @ghost@gmail.com!' })
      .expect(200)

    expect(response.body.recipients).toEqual(['a@gmail.com'])
  })

  it('handles unicode and emoji in the notification body without error', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({
        teacher: 'ken@gmail.com',
        notification: '你好 🎉 @a@gmail.com 😀',
      })
      .expect(200)

    expect(response.body.recipients).toEqual(['a@gmail.com'])
  })

  it('returns 404 for an unknown teacher', async () => {
    await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'ghost@gmail.com', notification: 'Hello' })
      .expect(404)
  })

  it('rejects an empty notification body', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'ken@gmail.com', notification: '' })
      .expect(400)

    expect(response.body.errors[0].field).toBe('notification')
  })

  it('rejects a notification over the max length', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({
        teacher: 'ken@gmail.com',
        notification: 'x'.repeat(MAX_NOTIFICATION_LENGTH + 1),
      })
      .expect(400)

    expect(response.body.errors[0].field).toBe('notification')
  })

  it('accepts a notification at exactly the max length', async () => {
    await registerStudents(app, 'ken@gmail.com', ['a@gmail.com'])

    await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({
        teacher: 'ken@gmail.com',
        notification: 'x'.repeat(MAX_NOTIFICATION_LENGTH),
      })
      .expect(200)
  })

  it("does not leak another teacher's registered students", async () => {
    await registerStudents(app, 'ken@gmail.com', ['ken-student@gmail.com'])
    await registerStudents(app, 'lonely@gmail.com', [
      'lonely-student@gmail.com',
    ])

    const response = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'lonely@gmail.com', notification: 'no mentions here' })
      .expect(200)

    expect(response.body.recipients).toEqual(['lonely-student@gmail.com'])
  })
})
