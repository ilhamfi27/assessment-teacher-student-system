import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'

import { cleanDatabase } from '../helpers/clean-database'
import { createTestApp } from '../helpers/create-test-app'
import { registerStudents } from '../helpers/register-students'

describe('Classroom data isolation & workflows (e2e)', () => {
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

  it('supports a full register -> common-students -> suspend -> retrieve-for-notifications workflow', async () => {
    await registerStudents(app, 'teacherken@gmail.com', [
      'studentjon@gmail.com',
      'studenthon@gmail.com',
    ])
    await registerStudents(app, 'teacherjoe@gmail.com', [
      'studentjon@gmail.com',
    ])

    const common = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['teacherken@gmail.com', 'teacherjoe@gmail.com'] })
      .expect(200)
    expect(common.body.students).toEqual(['studentjon@gmail.com'])

    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'studenthon@gmail.com' })
      .expect(204)

    const notifications = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({
        teacher: 'teacherken@gmail.com',
        notification: 'Hello all, @studentjon@gmail.com please see me',
      })
      .expect(200)
    expect(notifications.body.recipients).toEqual(['studentjon@gmail.com'])
  })

  it('keeps unrelated teachers and students fully isolated from each other', async () => {
    await registerStudents(app, 'teacherA@gmail.com', [
      'studentA1@gmail.com',
      'studentA2@gmail.com',
    ])
    await registerStudents(app, 'teacherB@gmail.com', ['studentB1@gmail.com'])

    const commonForA = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: 'teacherA@gmail.com' })
      .expect(200)
    expect([...commonForA.body.students].sort()).toEqual(
      ['studentA1@gmail.com', 'studentA2@gmail.com'].sort()
    )

    const notificationsForB = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'teacherB@gmail.com', notification: 'Hello' })
      .expect(200)
    expect(notificationsForB.body.recipients).toEqual(['studentB1@gmail.com'])
  })

  it('correctly resolves a many-to-many web of teachers and students', async () => {
    // studentX is shared by every teacher; studentY only by teacher1 & teacher2.
    await registerStudents(app, 'teacher1@gmail.com', [
      'studentX@gmail.com',
      'studentY@gmail.com',
    ])
    await registerStudents(app, 'teacher2@gmail.com', [
      'studentX@gmail.com',
      'studentY@gmail.com',
    ])
    await registerStudents(app, 'teacher3@gmail.com', ['studentX@gmail.com'])

    const allThree = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({
        teacher: [
          'teacher1@gmail.com',
          'teacher2@gmail.com',
          'teacher3@gmail.com',
        ],
      })
      .expect(200)
    expect(allThree.body.students).toEqual(['studentX@gmail.com'])

    const firstTwo = await request(app.getHttpServer())
      .get('/api/common-students')
      .query({ teacher: ['teacher1@gmail.com', 'teacher2@gmail.com'] })
      .expect(200)
    expect([...firstTwo.body.students].sort()).toEqual(
      ['studentX@gmail.com', 'studentY@gmail.com'].sort()
    )
  })

  it('lets a suspended student be re-registered to a new teacher and stay suspended', async () => {
    await registerStudents(app, 'teacher1@gmail.com', ['student@gmail.com'])
    await request(app.getHttpServer())
      .post('/api/suspend')
      .send({ student: 'student@gmail.com' })
      .expect(204)

    await registerStudents(app, 'teacher2@gmail.com', ['student@gmail.com'])

    const notifications = await request(app.getHttpServer())
      .post('/api/retrieve-for-notifications')
      .send({ teacher: 'teacher2@gmail.com', notification: 'Hello' })
      .expect(200)
    expect(notifications.body.recipients).toEqual([])
  })
})
