import { describe, expect, it } from 'vitest'

import { authMeOutputSchema, healthOutputSchema } from './index'

describe('health and auth schemas', () => {
    it('parses health responses', () => {
        expect(
            healthOutputSchema.parse({
                status: 'ok',
                timestamp: '2026-01-02T03:04:05Z',
                service: 'head-stack-api',
            })
        ).toEqual({
            status: 'ok',
            timestamp: '2026-01-02T03:04:05Z',
            service: 'head-stack-api',
        })
    })

    it('rejects non-ok health status and wrong service', () => {
        expect(
            healthOutputSchema.safeParse({
                status: 'degraded',
                timestamp: '2026-01-02T03:04:05Z',
                service: 'head-stack-api',
            }).success
        ).toBe(false)
        expect(
            healthOutputSchema.safeParse({
                status: 'ok',
                timestamp: '2026-01-02T03:04:05Z',
                service: 'other-api',
            }).success
        ).toBe(false)
    })

    it('parses auth me responses', () => {
        expect(
            authMeOutputSchema.parse({
                user: { id: 'u1', email: 'a@example.com', name: 'Ada' },
            }).user.email
        ).toBe('a@example.com')
        expect(
            authMeOutputSchema.safeParse({
                user: { id: 'u1', email: 'a@example.com' },
            }).success
        ).toBe(false)
        expect(authMeOutputSchema.safeParse({}).success).toBe(false)
    })
})
