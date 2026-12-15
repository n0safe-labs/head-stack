import {
    Global,
    Inject,
    Injectable,
    Module,
    type OnApplicationShutdown,
} from '@nestjs/common'

import { createDatabase, type DatabaseClient } from '@head-stack/database'

import { loadEnv, type Env } from './env'

export const APP_CONFIG = Symbol('APP_CONFIG')
export const DATABASE = Symbol('DATABASE')

@Injectable()
export class DatabaseLifecycle implements OnApplicationShutdown {
    constructor(@Inject(DATABASE) private readonly client: DatabaseClient) {}

    async onApplicationShutdown(): Promise<void> {
        await this.client.close()
    }
}

@Global()
@Module({
    providers: [
        { provide: APP_CONFIG, useFactory: loadEnv },
        {
            provide: DATABASE,
            inject: [APP_CONFIG],
            useFactory: (config: Env): DatabaseClient =>
                createDatabase(config.DATABASE_URL),
        },
        DatabaseLifecycle,
    ],
    exports: [APP_CONFIG, DATABASE],
})
export class DatabaseModule {}
