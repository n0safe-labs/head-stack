import { describe, expect, it } from 'vitest'

import { toAuthContext, type HeadStackSession } from './session'

function makeSession(): HeadStackSession {
    const now = new Date('2026-01-01T00:00:00.000Z')
    return {
        session: {
            id: 'session-1',
            createdAt: now,
            updatedAt: now,
            userId: 'user-1',
            expiresAt: new Date('2026-01-31T00:00:00.000Z'),
            token: 'token-1',
            ipAddress: null,
            userAgent: null,
        },
        user: {
            id: 'user-1',
            createdAt: now,
            updatedAt: now,
            email: 'user@example.test',
            emailVerified: false,
            name: 'Test User',
            image: null,
        },
    }
}

describe('toAuthContext', () => {
    it('returns logged-out context for null and undefined sessions', () => {
        for (const input of [null, undefined]) {
            const context = toAuthContext(input)
            expect(context).toEqual({
                isLoggedIn: false,
                session: null,
                user: null,
            })
            if (context.isLoggedIn) {
                throw new Error('expected logged-out context')
            }
            expect(context.session).toBeNull()
            expect(context.user).toBeNull()
        }
    })

    it('returns logged-in context with session and user', () => {
        const session = makeSession()
        const context = toAuthContext(session)

        expect(context.isLoggedIn).toBe(true)
        if (!context.isLoggedIn) {
            throw new Error('expected logged-in context')
        }
        expect(context.session.id).toBe('session-1')
        expect(context.user.id).toBe('user-1')
        expect(context.user.email).toBe('user@example.test')
    })
})
