import {
    Inject,
    Module,
    type MiddlewareConsumer,
    type NestModule,
} from '@nestjs/common'

import {
    createHeadStackAuth,
    toNodeHandler,
    type HeadStackAuth,
} from '@head-stack/auth'
import type { DatabaseClient } from '@head-stack/database'

import { APP_CONFIG, DATABASE } from '../config/database.module'

import { AuthController } from './auth.controller'
import { AUTH } from './auth.token'
import { SessionMiddleware } from './session.middleware'

import type { Env } from '../config/env'

@Module({
    controllers: [AuthController],
    providers: [
        {
            provide: AUTH,
            inject: [APP_CONFIG, DATABASE],
            useFactory: (config: Env, client: DatabaseClient): HeadStackAuth =>
                createHeadStackAuth({
                    db: client.db,
                    secret: config.BETTER_AUTH_SECRET,
                    baseURL: config.BETTER_AUTH_URL,
                    webOrigin: config.WEB_ORIGIN,
                    trustedOrigins: config.TRUSTED_ORIGINS,
                }),
        },
        SessionMiddleware,
    ],
})
export class AuthModule implements NestModule {
    constructor(@Inject(AUTH) private readonly auth: HeadStackAuth) {}

    configure(consumer: MiddlewareConsumer): void {
        consumer.apply(toNodeHandler(this.auth)).forRoutes('/api/auth')
        consumer.apply(SessionMiddleware).forRoutes('*path')
    }
}
