import { Injectable, NotFoundException } from '@nestjs/common'
import { MENTION_REGEX } from 'src/shared/constants/classroom'
import type { MStudent } from 'src/shared/zod/modelSchema/MStudentSchema'

import { ClassroomRepository } from './classroom.repository'

@Injectable()
export class ClassroomService {
  constructor(private readonly repository: ClassroomRepository) {}

  async register(teacherEmail: string, studentEmails: string[]): Promise<void> {
    await this.repository.registerStudentsToTeacher(teacherEmail, studentEmails)
  }

  async getCommonStudents(teacherEmails: string[]): Promise<string[]> {
    const uniqueTeacherEmails = [...new Set(teacherEmails)]
    const teachers =
      await this.repository.findTeachersByEmails(uniqueTeacherEmails)
    if (teachers.length < uniqueTeacherEmails.length) return []

    const teacherIds = teachers.map((teacher) => teacher.id)
    const registrations =
      await this.repository.findRegistrationsForTeachers(teacherIds)

    const teacherIdsByStudent = new Map<string, Set<string>>()
    const emailByStudent = new Map<string, string>()
    for (const { teacherId, student } of registrations) {
      emailByStudent.set(student.id, student.email)
      const linkedTeacherIds = teacherIdsByStudent.get(student.id) ?? new Set()
      linkedTeacherIds.add(teacherId)
      teacherIdsByStudent.set(student.id, linkedTeacherIds)
    }

    return [...teacherIdsByStudent.entries()]
      .filter(([, linkedTeacherIds]) =>
        teacherIds.every((id) => linkedTeacherIds.has(id))
      )
      .map(([studentId]) => emailByStudent.get(studentId) as string)
  }

  async suspend(studentEmail: string): Promise<void> {
    const student = await this.repository.findStudentByEmail(studentEmail)
    if (!student) {
      throw new NotFoundException(`Student ${studentEmail} not found`)
    }

    await this.repository.suspendStudentById(student.id)
  }

  async retrieveForNotifications(
    teacherEmail: string,
    notificationText: string
  ): Promise<string[]> {
    const teacher = await this.repository.findTeacherByEmail(teacherEmail)
    if (!teacher) {
      throw new NotFoundException(`Teacher ${teacherEmail} not found`)
    }

    const mentionedEmails = [...notificationText.matchAll(MENTION_REGEX)].map(
      (match) => match[1]
    )

    const [registeredStudents, mentionedStudents] = await Promise.all([
      this.repository.findStudentsRegisteredToTeacher(teacher.id),
      mentionedEmails.length > 0
        ? this.repository.findStudentsByEmails(mentionedEmails)
        : Promise.resolve<MStudent[]>([]),
    ])

    const recipients = new Map<string, MStudent>()
    for (const student of [...registeredStudents, ...mentionedStudents]) {
      if (!student.suspendedAt) {
        recipients.set(student.email, student)
      }
    }

    return [...recipients.keys()]
  }
}
