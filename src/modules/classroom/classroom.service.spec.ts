import { NotFoundException } from '@nestjs/common'

import { ClassroomService } from './classroom.service'
import {
  createRepositoryMock,
  makeStudent,
  makeTeacher,
} from './classroom.test-helpers'

describe('ClassroomService.register', () => {
  it('delegates to the repository with the given teacher and students', async () => {
    const repository = createRepositoryMock()
    repository.registerStudentsToTeacher.mockResolvedValue(undefined)

    const service = new ClassroomService(repository)
    await service.register('ken@gmail.com', ['jon@gmail.com', 'hon@gmail.com'])

    expect(repository.registerStudentsToTeacher).toHaveBeenCalledWith(
      'ken@gmail.com',
      ['jon@gmail.com', 'hon@gmail.com']
    )
    expect(repository.registerStudentsToTeacher).toHaveBeenCalledTimes(1)
  })

  it('propagates a failure from the repository', async () => {
    const repository = createRepositoryMock()
    repository.registerStudentsToTeacher.mockRejectedValue(
      new Error('db unavailable')
    )

    const service = new ClassroomService(repository)

    await expect(
      service.register('ken@gmail.com', ['jon@gmail.com'])
    ).rejects.toThrow('db unavailable')
  })
})

describe('ClassroomService.getCommonStudents', () => {
  it('returns all students of a single teacher', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher({ email: 'ken@gmail.com' })
    const common1 = makeStudent({ email: 'common1@gmail.com' })
    const onlyKen = makeStudent({ email: 'onlyken@gmail.com' })

    repository.findTeachersByEmails.mockResolvedValue([ken])
    repository.findRegistrationsForTeachers.mockResolvedValue([
      { teacherId: ken.id, student: common1 },
      { teacherId: ken.id, student: onlyKen },
    ])

    const service = new ClassroomService(repository)
    const result = await service.getCommonStudents(['ken@gmail.com'])

    expect(result.sort()).toEqual(
      ['common1@gmail.com', 'onlyken@gmail.com'].sort()
    )
    expect(repository.findRegistrationsForTeachers).toHaveBeenCalledWith([
      ken.id,
    ])
  })

  it('intersects students across multiple teachers with full overlap', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()
    const joe = makeTeacher()
    const common1 = makeStudent({ email: 'common1@gmail.com' })
    const common2 = makeStudent({ email: 'common2@gmail.com' })

    repository.findTeachersByEmails.mockResolvedValue([ken, joe])
    repository.findRegistrationsForTeachers.mockResolvedValue([
      { teacherId: ken.id, student: common1 },
      { teacherId: ken.id, student: common2 },
      { teacherId: joe.id, student: common1 },
      { teacherId: joe.id, student: common2 },
    ])

    const service = new ClassroomService(repository)
    const result = await service.getCommonStudents([ken.email, joe.email])

    expect(result.sort()).toEqual(
      ['common1@gmail.com', 'common2@gmail.com'].sort()
    )
  })

  it('returns only the overlap when teachers partially overlap', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()
    const joe = makeTeacher()
    const common = makeStudent({ email: 'common@gmail.com' })
    const onlyKen = makeStudent({ email: 'onlyken@gmail.com' })

    repository.findTeachersByEmails.mockResolvedValue([ken, joe])
    repository.findRegistrationsForTeachers.mockResolvedValue([
      { teacherId: ken.id, student: common },
      { teacherId: ken.id, student: onlyKen },
      { teacherId: joe.id, student: common },
    ])

    const service = new ClassroomService(repository)
    const result = await service.getCommonStudents([ken.email, joe.email])

    expect(result).toEqual(['common@gmail.com'])
  })

  it('returns empty when there is no overlap at all', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()
    const joe = makeTeacher()

    repository.findTeachersByEmails.mockResolvedValue([ken, joe])
    repository.findRegistrationsForTeachers.mockResolvedValue([
      { teacherId: ken.id, student: makeStudent({ email: 'a@gmail.com' }) },
      { teacherId: joe.id, student: makeStudent({ email: 'b@gmail.com' }) },
    ])

    const service = new ClassroomService(repository)
    const result = await service.getCommonStudents([ken.email, joe.email])

    expect(result).toEqual([])
  })

  it('returns empty when one of the requested teachers does not exist', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()

    repository.findTeachersByEmails.mockResolvedValue([ken])
    repository.findRegistrationsForTeachers.mockResolvedValue([
      { teacherId: ken.id, student: makeStudent() },
    ])

    const service = new ClassroomService(repository)
    const result = await service.getCommonStudents([
      ken.email,
      'ghost@gmail.com',
    ])

    expect(result).toEqual([])
    expect(repository.findRegistrationsForTeachers).not.toHaveBeenCalled()
  })

  it('treats a duplicated teacher email the same as requesting it once', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher({ email: 'ken@gmail.com' })
    const student = makeStudent({ email: 's@gmail.com' })

    repository.findTeachersByEmails.mockResolvedValue([ken])
    repository.findRegistrationsForTeachers.mockResolvedValue([
      { teacherId: ken.id, student },
    ])

    const service = new ClassroomService(repository)
    const result = await service.getCommonStudents([
      'ken@gmail.com',
      'ken@gmail.com',
    ])

    expect(result).toEqual(['s@gmail.com'])
    expect(repository.findTeachersByEmails).toHaveBeenCalledWith([
      'ken@gmail.com',
    ])
  })
})

describe('ClassroomService.suspend', () => {
  it('suspends a known student', async () => {
    const repository = createRepositoryMock()
    const student = makeStudent({ email: 'mary@gmail.com' })
    repository.findStudentByEmail.mockResolvedValue(student)
    repository.suspendStudentById.mockResolvedValue({
      ...student,
      suspendedAt: new Date(),
    })

    const service = new ClassroomService(repository)
    await service.suspend('mary@gmail.com')

    expect(repository.suspendStudentById).toHaveBeenCalledWith(student.id)
  })

  it('throws NotFoundException for an unknown student', async () => {
    const repository = createRepositoryMock()
    repository.findStudentByEmail.mockResolvedValue(null)

    const service = new ClassroomService(repository)

    await expect(service.suspend('ghost@gmail.com')).rejects.toThrow(
      NotFoundException
    )
    expect(repository.suspendStudentById).not.toHaveBeenCalled()
  })
})

describe('ClassroomService.retrieveForNotifications', () => {
  it('returns registered students when nobody is mentioned', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher({ email: 'ken@gmail.com' })
    const bob = makeStudent({ email: 'bob@gmail.com' })

    repository.findTeacherByEmail.mockResolvedValue(ken)
    repository.findStudentsRegisteredToTeacher.mockResolvedValue([bob])

    const service = new ClassroomService(repository)
    const result = await service.retrieveForNotifications(
      'ken@gmail.com',
      'Hey everybody'
    )

    expect(result).toEqual(['bob@gmail.com'])
    expect(repository.findStudentsByEmails).not.toHaveBeenCalled()
  })

  it('includes mentioned students regardless of registration', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher({ email: 'ken@gmail.com' })
    const bob = makeStudent({ email: 'bob@gmail.com' })
    const agnes = makeStudent({ email: 'agnes@gmail.com' })
    const miche = makeStudent({ email: 'miche@gmail.com' })

    repository.findTeacherByEmail.mockResolvedValue(ken)
    repository.findStudentsRegisteredToTeacher.mockResolvedValue([bob])
    repository.findStudentsByEmails.mockResolvedValue([agnes, miche])

    const service = new ClassroomService(repository)
    const result = await service.retrieveForNotifications(
      'ken@gmail.com',
      'Hello students! @agnes@gmail.com @miche@gmail.com'
    )

    expect(result.sort()).toEqual(
      ['bob@gmail.com', 'agnes@gmail.com', 'miche@gmail.com'].sort()
    )
    expect(repository.findStudentsByEmails).toHaveBeenCalledWith([
      'agnes@gmail.com',
      'miche@gmail.com',
    ])
  })

  it('excludes a suspended student even if mentioned', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()
    const suspended = makeStudent({
      email: 'suspended@gmail.com',
      suspendedAt: new Date(),
    })

    repository.findTeacherByEmail.mockResolvedValue(ken)
    repository.findStudentsRegisteredToTeacher.mockResolvedValue([])
    repository.findStudentsByEmails.mockResolvedValue([suspended])

    const service = new ClassroomService(repository)
    const result = await service.retrieveForNotifications(
      ken.email,
      '@suspended@gmail.com'
    )

    expect(result).toEqual([])
  })

  it('does not duplicate a student who is both registered and mentioned', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()
    const bob = makeStudent({ email: 'bob@gmail.com' })

    repository.findTeacherByEmail.mockResolvedValue(ken)
    repository.findStudentsRegisteredToTeacher.mockResolvedValue([bob])
    repository.findStudentsByEmails.mockResolvedValue([bob])

    const service = new ClassroomService(repository)
    const result = await service.retrieveForNotifications(
      ken.email,
      '@bob@gmail.com'
    )

    expect(result).toEqual(['bob@gmail.com'])
  })

  it('silently excludes a mentioned email with no matching student', async () => {
    const repository = createRepositoryMock()
    const ken = makeTeacher()

    repository.findTeacherByEmail.mockResolvedValue(ken)
    repository.findStudentsRegisteredToTeacher.mockResolvedValue([])
    repository.findStudentsByEmails.mockResolvedValue([])

    const service = new ClassroomService(repository)
    const result = await service.retrieveForNotifications(
      ken.email,
      '@ghost@gmail.com'
    )

    expect(result).toEqual([])
  })

  it('throws NotFoundException when the teacher does not exist', async () => {
    const repository = createRepositoryMock()
    repository.findTeacherByEmail.mockResolvedValue(null)

    const service = new ClassroomService(repository)

    await expect(
      service.retrieveForNotifications('ghost@gmail.com', 'hi')
    ).rejects.toThrow(NotFoundException)
  })
})
