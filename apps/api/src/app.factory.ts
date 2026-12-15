import 'reflect-metadata'

import { NestFactory } from '@nestjs/core'

import { AppModule } from './app.module'
import { APP_CONFIG } from './config/database.module'
import { createRateLimitMiddleware } from './http/rate-limit'
import { securityHeadersMiddleware } from './http/security-headers'

import type { Env } from './config/env'
import type { INestApplication } from '@nestjs/common'

export async function createApp(): Promise<INestApplication> {
    const app = await NestFactory.create(AppModule, { bodyParser: false })
    const config = app.get<Env>(APP_CONFIG)
    app.enableCors({
        origin: [...new Set([config.WEB_ORIGIN, ...config.TRUSTED_ORIGINS])],
        credentials: true,
    })
    app.use(securityHeadersMiddleware)
    app.use(createRateLimitMiddleware())
    app.enableShutdownHooks()
    return app
}
