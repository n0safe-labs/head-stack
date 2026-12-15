import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { bearer } from 'better-auth/plugins'

import { authSchema, type HeadStackDatabase } from '@head-stack/database'

export interface CreateHeadStackAuthOptions {
    db: HeadStackDatabase
    secret: string
    baseURL: string
    trustedOrigins?: readonly string[]
    webOrigin?: string
}

export function buildTrustedOrigins(input: {
    baseURL: string
    webOrigin?: string
    trustedOrigins?: readonly string[]
}): string[] {
    const candidates = [
        input.baseURL,
        input.webOrigin,
        ...(input.trustedOrigins ?? []),
    ]
    const seen = new Set<string>()
    const origins: string[] = []

    for (const candidate of candidates) {
        if (candidate === undefined) continue
        const origin = candidate.trim()
        if (origin === '' || seen.has(origin)) continue
        seen.add(origin)
        origins.push(origin)
    }

    return origins
}

export function createHeadStackAuth(options: CreateHeadStackAuthOptions) {
    if (options.secret.trim() === '') {
        throw new Error('Head Stack auth secret is required')
    }
    if (options.baseURL.trim() === '') {
        throw new Error('Head Stack auth baseURL is required')
    }

    return betterAuth({
        baseURL: options.baseURL,
        basePath: '/api/auth',
        secret: options.secret,
        database: drizzleAdapter(options.db, {
            provider: 'pg',
            schema: authSchema,
        }),
        emailAndPassword: { enabled: true },
        trustedOrigins: buildTrustedOrigins(options),
        plugins: [bearer()],
        session: {
            expiresIn: 60 * 60 * 24 * 30,
            updateAge: 60 * 60 * 24,
        },
    })
}

export type HeadStackAuth = ReturnType<typeof createHeadStackAuth>
