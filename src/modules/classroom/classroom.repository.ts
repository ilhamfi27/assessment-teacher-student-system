import { Injectable } from '@nestjs/common'
import { MAX_REGISTER_ATTEMPTS } from 'src/shared/constants/classroom'
import { RETRYABLE_TRANSACTION_ERROR_CODES } from 'src/shared/constants/prisma-error-codes'
import { PrismaService } from 'src/shared/prisma/prisma.service'
import type { Db } from 'src/shared/prisma/prisma.types'
import { isPrismaErrorWithCode } from 'src/shared/utils/prisma-error.util'
import type { MStudent } from 'src/shared/zod/modelSchema/MStudentSchema'
import type { MTeacher } from 'src/shared/zod/modelSchema/MTeacherSchema'

@Injectable()
export class ClassroomRepository {
  constructor(private readonly prisma: PrismaService) {}

  upsertTeacher(email: string, db: Db = this.prisma.client): Promise<MTeacher> {
    return db.mTeacher.upsert({
      where: { email },
      create: { email },
      update: {},
    })
  }

  async registerStudentsToTeacher(
    teacherEmail: string,
    studentEmails: string[]
  ): Promise<void> {
    for (let attempt = 1; attempt <= MAX_REGISTER_ATTEMPTS; attempt++) {
      try {
        await this.prisma.transaction(async (tx) => {
          const teacher = await this.upsertTeacher(teacherEmail, tx)

          await tx.mStudent.createMany({
            data: studentEmails.map((email) => ({ email })),
            skipDuplicates: true,
          })

          const students = await tx.mStudent.findMany({
            where: { email: { in: studentEmails } },
            select: { id: true },
          })

          await tx.tStudentTeacher.createMany({
            data: students.map((student) => ({
              studentId: student.id,
              teacherId: teacher.id,
            })),
            skipDuplicates: true,
          })
        })
        return
      } catch (error) {
        if (
          isPrismaErrorWithCode(error, RETRYABLE_TRANSACTION_ERROR_CODES) &&
          attempt < MAX_REGISTER_ATTEMPTS
        ) {
          continue
        }
        throw error
      }
    }
  }

  findTeacherByEmail(email: string): Promise<MTeacher | null> {
    return this.prisma.client.mTeacher.findUnique({ where: { email } })
  }

  findTeachersByEmails(emails: string[]): Promise<MTeacher[]> {
    return this.prisma.client.mTeacher.findMany({
      where: { email: { in: emails } },
    })
  }

  async findStudentsRegisteredToTeacher(
    teacherId: string
  ): Promise<MStudent[]> {
    const rows = await this.prisma.client.tStudentTeacher.findMany({
      where: { teacherId },
      include: { student: true },
    })
    return rows.map((row) => row.student)
  }

  async findRegistrationsForTeachers(
    teacherIds: string[]
  ): Promise<Array<{ teacherId: string; student: MStudent }>> {
    const rows = await this.prisma.client.tStudentTeacher.findMany({
      where: { teacherId: { in: teacherIds } },
      include: { student: true },
    })
    return rows.map((row) => ({
      teacherId: row.teacherId,
      student: row.student,
    }))
  }

  findStudentByEmail(email: string): Promise<MStudent | null> {
    return this.prisma.client.mStudent.findUnique({ where: { email } })
  }

  findStudentsByEmails(emails: string[]): Promise<MStudent[]> {
    return this.prisma.client.mStudent.findMany({
      where: { email: { in: emails } },
    })
  }

  suspendStudentById(
    id: string,
    db: Db = this.prisma.client
  ): Promise<MStudent> {
    return db.mStudent.update({
      where: { id },
      data: { suspendedAt: new Date() },
    })
  }
}
