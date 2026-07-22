import { INestApplication } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'

import { configureApp } from '../../src/bootstrap'
import { AppModule } from '../../src/modules/app.module'

/** Boots a real Nest app with the same wiring as main.ts, for e2e specs. */
export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile()

  const app = moduleFixture.createNestApplication()
  configureApp(app)
  await app.init()

  return app
}
