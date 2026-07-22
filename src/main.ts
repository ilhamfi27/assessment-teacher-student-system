import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { IoAdapter } from '@nestjs/platform-socket.io'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { apiReference } from '@scalar/nestjs-api-reference'
import { cleanupOpenApiDoc } from 'nestjs-zod'

import { configureApp } from './bootstrap'
import { AppModule } from './modules/app.module'
import { NodeEnv } from './shared/constants/env'
import { DOCS_PATH } from './shared/constants/http'
import { DEFAULT_APP_PORT } from './shared/constants/network'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  const config = app.get(ConfigService)
  const isProduction = config.get<string>('NODE_ENV') === NodeEnv.Production

  // Prefix, cookies, validation, error shape — shared with e2e tests
  configureApp(app)

  // Enable Socket.io via the platform adapter
  app.useWebSocketAdapter(new IoAdapter(app))

  // Let NestJS handle SIGTERM/SIGINT gracefully (close DB connections, etc.)
  app.enableShutdownHooks()

  // API docs (Scalar, rendering the OpenAPI doc @nestjs/swagger generates) —
  // available in non-production environments only
  if (!isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Teacher Database API')
      .setDescription(
        'REST API documentation for the Teacher Database API service'
      )
      .setVersion('1.0')
      .build()
    const document = cleanupOpenApiDoc(
      SwaggerModule.createDocument(app, swaggerConfig)
    )
    app.use(DOCS_PATH, apiReference({ content: document }))
  }

  const port = config.get<number>('PORT') ?? DEFAULT_APP_PORT
  await app.listen(port).then(() => {
    Logger.log(`Server is running on http://localhost:${port}`, 'Bootstrap')
    if (!isProduction) {
      Logger.log(
        `API docs available at http://localhost:${port}${DOCS_PATH}`,
        'Bootstrap'
      )
    }
  })
}

bootstrap().catch((err) => {
  Logger.error('Error starting the server', err, 'Bootstrap')
  process.exit(1)
})
