import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { validateEnv } from '../config/env.validation'
import { PrismaModule } from '../shared/prisma/prisma.module'
import { ClassroomModule } from './classroom/classroom.module'
import { HealthModule } from './health/health.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    HealthModule,
    ClassroomModule,
  ],
})
export class AppModule {}
