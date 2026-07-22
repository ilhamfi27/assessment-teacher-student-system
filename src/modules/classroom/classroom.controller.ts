import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import {
  CommonStudentsQueryDto,
  RegisterDto,
  RetrieveForNotificationsDto,
  SuspendDto,
  type CommonStudentsResponse,
  type RetrieveForNotificationsResponse,
} from 'src/shared/schemas/classroom.schema'

import { ClassroomService } from './classroom.service'

@ApiTags('Classroom')
@Controller()
export class ClassroomController {
  constructor(private readonly classroomService: ClassroomService) {}

  @Post('register')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Register one or more students to a teacher' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Students registered',
  })
  async register(@Body() dto: RegisterDto): Promise<void> {
    await this.classroomService.register(dto.teacher, dto.students)
  }

  @Get('common-students')
  @ApiOperation({
    summary: 'Get students common to all of the given teachers',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    schema: { example: { students: ['commonstudent1@gmail.com'] } },
  })
  async getCommonStudents(
    @Query() query: CommonStudentsQueryDto
  ): Promise<CommonStudentsResponse> {
    const students = await this.classroomService.getCommonStudents(
      query.teachers
    )
    return { students }
  }

  @Post('suspend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Suspend a student' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Student suspended',
  })
  async suspend(@Body() dto: SuspendDto): Promise<void> {
    await this.classroomService.suspend(dto.student)
  }

  @Post('retrieve-for-notifications')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get students eligible for a notification' })
  @ApiResponse({
    status: HttpStatus.OK,
    schema: { example: { recipients: ['studentbob@gmail.com'] } },
  })
  async retrieveForNotifications(
    @Body() dto: RetrieveForNotificationsDto
  ): Promise<RetrieveForNotificationsResponse> {
    const recipients = await this.classroomService.retrieveForNotifications(
      dto.teacher,
      dto.notification
    )
    return { recipients }
  }
}
