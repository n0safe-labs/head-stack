import { describe, expect, it } from 'vitest'

import { selectRateLimitClass, SlidingWindowRateLimiter } from './rate-limit'

describe('SlidingWindowRateLimiter', () => {
    it('allows up to max requests then denies without consuming a slot', () => {
        const now = 0
        const limiter = new SlidingWindowRateLimiter({
            windowMs: 1000,
            max: 2,
            now: () => now,
        })

        expect(limiter.check('client')).toEqual({
            allowed: true,
            remaining: 1,
            retryAfterSeconds: 0,
        })
        expect(limiter.check('client')).toEqual({
            allowed: true,
            remaining: 0,
            retryAfterSeconds: 0,
        })
        expect(limiter.check('client')).toEqual({
            allowed: false,
            remaining: 0,
            retryAfterSeconds: 1,
        })
        expect(limiter.check('client')).toEqual({
            allowed: false,
            remaining: 0,
            retryAfterSeconds: 1,
        })
    })

    it('computes retryAfterSeconds until the oldest timestamp leaves the window', () => {
        let now = 0
        const limiter = new SlidingWindowRateLimiter({
            windowMs: 60_000,
            max: 1,
            now: () => now,
        })

        expect(limiter.check('client').allowed).toBe(true)
        now = 15_500
        expect(limiter.check('client')).toEqual({
            allowed: false,
            remaining: 0,
            retryAfterSeconds: 45,
        })
    })

    it('allows again once the window slides past old requests', () => {
        let now = 0
        const limiter = new SlidingWindowRateLimiter({
            windowMs: 60_000,
            max: 1,
            now: () => now,
        })

        expect(limiter.check('client').allowed).toBe(true)
        now = 59_999
        expect(limiter.check('client').allowed).toBe(false)
        now = 60_000
        expect(limiter.check('client')).toEqual({
            allowed: true,
            remaining: 0,
            retryAfterSeconds: 0,
        })
    })

    it('keeps separate keys independent', () => {
        const now = 0
        const limiter = new SlidingWindowRateLimiter({
            windowMs: 1000,
            max: 1,
            now: () => now,
        })

        expect(limiter.check('a').allowed).toBe(true)
        expect(limiter.check('a').allowed).toBe(false)
        expect(limiter.check('b').allowed).toBe(true)
        expect(limiter.check('b').allowed).toBe(false)
    })
})

describe('selectRateLimitClass', () => {
    it('classifies auth, general API and non-API paths', () => {
        expect(selectRateLimitClass('/api/auth')).toBe('auth')
        expect(selectRateLimitClass('/api/auth/sign-in/email')).toBe('auth')
        expect(selectRateLimitClass('/api')).toBe('general')
        expect(selectRateLimitClass('/api/example')).toBe('general')
        expect(selectRateLimitClass('/api/widgets')).toBe('general')
        expect(selectRateLimitClass('/health')).toBeNull()
        expect(selectRateLimitClass('/')).toBeNull()
    })
})
