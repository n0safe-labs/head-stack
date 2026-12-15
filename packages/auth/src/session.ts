import type { HeadStackAuth } from './config'

export type HeadStackSession = NonNullable<
    Awaited<ReturnType<HeadStackAuth['api']['getSession']>>
>

export type AuthContext =
    | { isLoggedIn: false; session: null; user: null }
    | {
          isLoggedIn: true
          session: HeadStackSession['session']
          user: HeadStackSession['user']
      }

export function toAuthContext(
    session: HeadStackSession | null | undefined
): AuthContext {
    if (!session) {
        return { isLoggedIn: false, session: null, user: null }
    }

    return {
        isLoggedIn: true,
        session: session.session,
        user: session.user,
    }
}

export { fromNodeHeaders, toNodeHandler } from 'better-auth/node'
