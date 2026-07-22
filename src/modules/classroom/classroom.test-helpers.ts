import type { MStudent } from 'src/shared/zod/modelSchema/MStudentSchema'
import type { MTeacher } from 'src/shared/zod/modelSchema/MTeacherSchema'

import { ClassroomRepository } from './classroom.repository'

let counter = 0

export function makeTeacher(overrides: Partial<MTeacher> = {}): MTeacher {
  counter += 1
  return {
    id: `teacher-${counter}`,
    email: `teacher${counter}@example.com`,
    name: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

export function makeStudent(overrides: Partial<MStudent> = {}): MStudent {
  counter += 1
  return {
    id: `student-${counter}`,
    email: `student${counter}@example.com`,
    name: null,
    suspendedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

export function createRepositoryMock(): jest.Mocked<ClassroomRepository> {
  return {
    registerStudentsToTeacher: jest.fn(),
    upsertTeacher: jest.fn(),
    findTeacherByEmail: jest.fn(),
    findTeachersByEmails: jest.fn(),
    findStudentsRegisteredToTeacher: jest.fn(),
    findRegistrationsForTeachers: jest.fn(),
    findStudentByEmail: jest.fn(),
    findStudentsByEmails: jest.fn(),
    suspendStudentById: jest.fn(),
  } as unknown as jest.Mocked<ClassroomRepository>
}
