import { Module, type ExecutionContext } from '@nestjs/common'
import { ORPCModule } from '@orpc/nest'

import { toAuthContext } from '@head-stack/auth'

import { AuthModule } from './auth/auth.module'
import { DatabaseModule } from './config/database.module'
import { HealthModule } from './modules/health/health.module'

import type { AppContext } from './orpc/context'
import type { Request } from 'express'

@Module({
    imports: [
        DatabaseModule,
        AuthModule,
        ORPCModule.forRoot({
            context: (executionContext: ExecutionContext): AppContext => {
                const request = executionContext
                    .switchToHttp()
                    .getRequest<Request>()
                return {
                    request,
                    auth: toAuthContext(request.session ?? null),
                }
            },
        }),
        HealthModule,
    ],
})
export class AppModule {}
