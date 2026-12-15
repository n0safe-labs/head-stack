import { z } from 'zod'

function parseTrustedOrigins(raw: string | undefined): string[] {
    if (raw === undefined) return []
    const seen = new Set<string>()
    const origins: string[] = []
    for (const entry of raw.split(',')) {
        const origin = entry.trim()
        if (origin === '' || seen.has(origin)) continue
        seen.add(origin)
        origins.push(origin)
    }
    return origins
}

export const envSchema = z.object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_URL: z.string().refine((value) => value.trim().length > 0, {
        message: 'DATABASE_URL must be non-empty',
    }),
    BETTER_AUTH_SECRET: z.string().min(16),
    BETTER_AUTH_URL: z.url().default('http://localhost:3001'),
    WEB_ORIGIN: z.url().default('http://localhost:3100'),
    TRUSTED_ORIGINS: z.string().optional().transform(parseTrustedOrigins),
    NODE_ENV: z
        .enum(['development', 'test', 'production'])
        .default('development'),
})

export type Env = z.output<typeof envSchema>

export function parseEnv(
    input: Record<string, string | undefined> = process.env
): Env {
    const result = envSchema.safeParse(input)
    if (!result.success) {
        const details = result.error.issues
            .map((issue) => {
                const path = issue.path.join('.')
                return `${path === '' ? 'env' : path}: ${issue.message}`
            })
            .join('; ')
        throw new Error(`Invalid environment configuration: ${details}`)
    }
    return result.data
}

export function loadEnv(): Env {
    return parseEnv()
}
