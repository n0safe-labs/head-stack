import type { NextFunction, Request, Response } from 'express'

export interface SlidingWindowRateLimiterOptions {
    windowMs: number
    max: number
    now?: () => number
}

export interface RateLimitResult {
    allowed: boolean
    remaining: number
    retryAfterSeconds: number
}

export class SlidingWindowRateLimiter {
    private readonly hits = new Map<string, number[]>()
    private readonly windowMs: number
    private readonly max: number
    private readonly now: () => number

    constructor(options: SlidingWindowRateLimiterOptions) {
        this.windowMs = options.windowMs
        this.max = options.max
        this.now = options.now ?? (() => Date.now())
    }

    check(key: string): RateLimitResult {
        const current = this.now()
        const cutoff = current - this.windowMs
        const timestamps = (this.hits.get(key) ?? []).filter(
            (timestamp) => timestamp > cutoff
        )
        if (timestamps.length >= this.max) {
            this.hits.set(key, timestamps)
            const oldest = timestamps[0]
            const retryAfterMs =
                oldest === undefined
                    ? this.windowMs
                    : oldest + this.windowMs - current
            return {
                allowed: false,
                remaining: 0,
                retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
            }
        }
        timestamps.push(current)
        this.hits.set(key, timestamps)
        return {
            allowed: true,
            remaining: this.max - timestamps.length,
            retryAfterSeconds: 0,
        }
    }
}

export type RateLimitClass = 'auth' | 'general'

export function selectRateLimitClass(path: string): RateLimitClass | null {
    if (path.startsWith('/api/auth')) return 'auth'
    if (path.startsWith('/api')) return 'general'
    return null
}

export interface RateLimitMiddlewareOptions {
    general?: { windowMs: number; max: number }
    auth?: { windowMs: number; max: number }
    now?: () => number
}

const DEFAULT_GENERAL = { windowMs: 60_000, max: 300 }
const DEFAULT_AUTH = { windowMs: 60_000, max: 30 }

function clientIp(req: Request): string {
    if (req.ip !== undefined && req.ip !== '') return req.ip
    const socketAddress = req.socket.remoteAddress
    if (socketAddress !== undefined && socketAddress !== '') {
        return socketAddress
    }
    return 'unknown'
}

export function createRateLimitMiddleware(
    options: RateLimitMiddlewareOptions = {}
): (req: Request, res: Response, next: NextFunction) => void {
    const general = new SlidingWindowRateLimiter({
        ...(options.general ?? DEFAULT_GENERAL),
        now: options.now,
    })
    const auth = new SlidingWindowRateLimiter({
        ...(options.auth ?? DEFAULT_AUTH),
        now: options.now,
    })

    return (req: Request, res: Response, next: NextFunction): void => {
        const rateClass = selectRateLimitClass(req.path)
        if (rateClass === null) {
            next()
            return
        }
        const ip = clientIp(req)
        const limiter = rateClass === 'auth' ? auth : general
        const result = limiter.check(`${rateClass}:${ip}`)
        if (!result.allowed) {
            res.setHeader('Retry-After', String(result.retryAfterSeconds))
            res.status(429).json({
                error: {
                    code: 'TOO_MANY_REQUESTS',
                    message: 'Too many requests',
                    retryAfterSeconds: result.retryAfterSeconds,
                },
            })
            return
        }
        next()
    }
}
