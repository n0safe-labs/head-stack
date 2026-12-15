import type { AuthContext } from '@head-stack/auth'

import type { Request } from 'express'

export interface AppContext {
    request: Request
    auth: AuthContext
}

declare module '@orpc/server' {
    interface DefaultInitialContext extends AppContext {}
}
