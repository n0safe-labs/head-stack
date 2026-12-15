import { ORPCError, os } from '@orpc/server'

import type { AppContext } from './context'

export const requireSession = os
    .$context<AppContext>()
    .middleware(({ context, next }) => {
        if (!context.auth.isLoggedIn) {
            throw new ORPCError('UNAUTHORIZED', {
                message: 'Authentication required',
            })
        }
        return next({ context: { auth: context.auth } })
    })

function normalizeName(name: string | null | undefined): string {
    return typeof name === 'string' ? name : ''
}

export function sessionUser(context: AppContext): {
    id: string
    email: string
    name: string
} {
    if (!context.auth.isLoggedIn) {
        throw new ORPCError('UNAUTHORIZED', {
            message: 'Authentication required',
        })
    }
    const { id, email, name } = context.auth.user
    return { id, email, name: normalizeName(name) }
}

export function sessionUserId(context: AppContext): string {
    return sessionUser(context).id
}
