import { describe, expect, it } from 'vitest'

import { parseEnv } from './env'

const baseEnv: Record<string, string | undefined> = {
    DATABASE_URL: 'postgres://headstack:headstack@localhost:5432/headstack',
    BETTER_AUTH_SECRET: '0123456789abcdef',
}

describe('parseEnv', () => {
    it('parses minimal env and applies defaults', () => {
        const env = parseEnv({ ...baseEnv })

        expect(env).toEqual({
            PORT: 3001,
            DATABASE_URL: baseEnv.DATABASE_URL,
            BETTER_AUTH_SECRET: baseEnv.BETTER_AUTH_SECRET,
            BETTER_AUTH_URL: 'http://localhost:3001',
            WEB_ORIGIN: 'http://localhost:3100',
            TRUSTED_ORIGINS: [],
            NODE_ENV: 'development',
        })
    })

    it('coerces PORT as an integer within range', () => {
        expect(parseEnv({ ...baseEnv, PORT: '4000' }).PORT).toBe(4000)

        for (const port of ['0', '65536', 'abc', '3000.5']) {
            expect(() => parseEnv({ ...baseEnv, PORT: port })).toThrow(
                /Invalid environment configuration/
            )
        }
    })

    it('parses TRUSTED_ORIGINS trimming, dropping empty entries and deduping', () => {
        const env = parseEnv({
            ...baseEnv,
            TRUSTED_ORIGINS:
                ' https://app.example.test , https://admin.example.test,, https://app.example.test , ',
        })

        expect(env.TRUSTED_ORIGINS).toEqual([
            'https://app.example.test',
            'https://admin.example.test',
        ])
    })

    it('rejects missing DATABASE_URL', () => {
        expect(() =>
            parseEnv({ BETTER_AUTH_SECRET: baseEnv.BETTER_AUTH_SECRET })
        ).toThrow(/DATABASE_URL/)
    })

    it('rejects short BETTER_AUTH_SECRET', () => {
        expect(() =>
            parseEnv({ ...baseEnv, BETTER_AUTH_SECRET: 'short' })
        ).toThrow(/Invalid environment configuration/)
    })

    it('rejects invalid NODE_ENV', () => {
        expect(() => parseEnv({ ...baseEnv, NODE_ENV: 'staging' })).toThrow(
            /Invalid environment configuration/
        )
    })
})
