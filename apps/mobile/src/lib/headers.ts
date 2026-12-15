export type MobilePlatform = 'ios' | 'android' | 'web'

export function normalizePlatform(os: string): MobilePlatform {
    const normalized = os.trim().toLowerCase()
    if (normalized === 'ios') return 'ios'
    if (normalized === 'android') return 'android'
    return 'web'
}

export interface MobileHeadersInput {
    token?: string | null
    platform: MobilePlatform
    appVersion: string
}

export function buildMobileHeaders(
    input: MobileHeadersInput
): Record<string, string> {
    const headers: Record<string, string> = {
        'x-head-stack-platform': input.platform,
        'x-head-stack-app-version': input.appVersion,
        Accept: 'application/json',
    }

    const token = input.token?.trim()
    if (token !== undefined && token.length > 0) {
        headers.Authorization = `Bearer ${token}`
    }

    return headers
}

export function readAuthTokenHeader(
    headers: Pick<Headers, 'get'>
): string | null {
    const token = headers.get('set-auth-token')?.trim()
    return token !== undefined && token.length > 0 ? token : null
}

export function readAuthTokenFromBody(body: unknown): string | null {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return null
    }

    const token = (body as Record<string, unknown>).token
    if (typeof token !== 'string') return null

    const trimmed = token.trim()
    return trimmed.length > 0 ? trimmed : null
}
