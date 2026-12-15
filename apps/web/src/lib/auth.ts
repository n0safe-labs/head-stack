export interface SessionUser {
    id: string
    email: string
    name: string
}

export interface SignInInput {
    email: string
    password: string
}

export interface SignUpInput {
    email: string
    password: string
    name: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
}

function parseUser(value: unknown): SessionUser | null {
    if (!isRecord(value)) return null
    const { id, email, name } = value
    if (
        typeof id !== 'string' ||
        typeof email !== 'string' ||
        typeof name !== 'string'
    ) {
        return null
    }
    return { id, email, name }
}

async function readJson(response: Response): Promise<unknown> {
    try {
        return (await response.json()) as unknown
    } catch {
        return null
    }
}

function errorMessageFrom(data: unknown, response: Response): string {
    if (isRecord(data)) {
        if (typeof data.message === 'string' && data.message.length > 0) {
            return data.message
        }
        if (typeof data.error === 'string' && data.error.length > 0) {
            return data.error
        }
    }
    return response.statusText || `Request failed (${String(response.status)})`
}

const JSON_HEADERS = { 'content-type': 'application/json' }

export async function getSession(): Promise<SessionUser | null> {
    const response = await fetch('/api/auth/get-session', {
        method: 'GET',
        credentials: 'include',
        headers: { accept: 'application/json' },
    })

    if (response.status === 401) return null
    const data = await readJson(response)
    if (!response.ok) {
        throw new Error(errorMessageFrom(data, response))
    }
    if (!isRecord(data)) return null
    return parseUser(data) ?? parseUser(data.user)
}

async function authenticate(
    path: '/api/auth/sign-in/email' | '/api/auth/sign-up/email',
    body: SignInInput | SignUpInput
): Promise<SessionUser> {
    const response = await fetch(path, {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
    })
    const data = await readJson(response)
    if (!response.ok) {
        throw new Error(errorMessageFrom(data, response))
    }
    if (!isRecord(data)) {
        throw new Error('Unexpected authentication response')
    }
    const user = parseUser(data.user)
    if (!user) {
        throw new Error('Unexpected authentication response')
    }
    return user
}

export function signInEmail(input: SignInInput): Promise<SessionUser> {
    return authenticate('/api/auth/sign-in/email', input)
}

export function signUpEmail(input: SignUpInput): Promise<SessionUser> {
    return authenticate('/api/auth/sign-up/email', input)
}

export async function signOut(): Promise<void> {
    const response = await fetch('/api/auth/sign-out', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({}),
    })
    if (!response.ok && response.status !== 401) {
        const data = await readJson(response)
        throw new Error(errorMessageFrom(data, response))
    }
}
