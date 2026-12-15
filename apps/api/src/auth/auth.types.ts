import type { HeadStackSession } from '@head-stack/auth'

declare module 'express' {
    interface Request {
        session: HeadStackSession | null
        user?: HeadStackSession['user']
    }
}

export {}
