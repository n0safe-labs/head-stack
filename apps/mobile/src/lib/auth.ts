import Constants from 'expo-constants'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { z } from 'zod'

import { API_URL, APP_VERSION_FALLBACK } from './config'
import {
    buildMobileHeaders,
    normalizePlatform,
    readAuthTokenFromBody,
    readAuthTokenHeader,
} from './headers'

export const AUTH_TOKEN_KEY = 'headstack.auth.token'

export interface AuthUser {
    id: string
    email: string
    name: string
}

let cachedToken: string | null = null
let hydrated = false
let hydrationPromise: Promise<string | null> | null = null

const authUserSchema = z
    .object({
        id: z.string().min(1),
        email: z.string().min(1),
        name: z.string().min(1),
    })
    .loose()

const sessionResponseSchema = z
    .object({
        user: authUserSchema,
    })
    .loose()

const authErrorSchema = z
    .object({
        message: z.string().optional(),
        code: z.string().optional(),
        error: z
            .union([
                z.string(),
                z.object({ message: z.string().optional() }).loose(),
            ])
            .optional(),
    })
    .loose()

function appVersion(): string {
    return Constants.expoConfig?.version ?? APP_VERSION_FALLBACK
}

export function authRequestHeaders(
    extra: Record<string, string> = {}
): Record<string, string> {
    return {
        ...buildMobileHeaders({
            token: getCachedAuthToken(),
            platform: normalizePlatform(Platform.OS),
            appVersion: appVersion(),
        }),
        ...extra,
    }
}

export function getCachedAuthToken(): string | null {
    return cachedToken
}

async function readStoredToken(): Promise<string | null> {
    if (Platform.OS !== 'web') {
        const value = await SecureStore.getItemAsync(AUTH_TOKEN_KEY)
        const trimmed = value?.trim()
        return trimmed !== undefined && trimmed.length > 0 ? trimmed : null
    }

    if (typeof localStorage === 'undefined') return null
    const value = localStorage.getItem(AUTH_TOKEN_KEY)?.trim()
    return value !== undefined && value.length > 0 ? value : null
}

function applyLoadedToken(token: string | null): string | null {
    if (!hydrated) {
        cachedToken = token
        hydrated = true
    }
    return cachedToken
}

export async function loadAuthToken(): Promise<string | null> {
    if (hydrated) return cachedToken
    if (hydrationPromise !== null) return hydrationPromise

    hydrationPromise = (async () => {
        try {
            const stored = await readStoredToken()
            return applyLoadedToken(stored)
        } catch {
            return applyLoadedToken(null)
        } finally {
            hydrationPromise = null
        }
    })()

    return hydrationPromise
}

export async function saveAuthToken(token: string): Promise<void> {
    const normalized = token.trim()
    if (normalized.length === 0) {
        throw new Error('Auth token cannot be empty')
    }

    cachedToken = normalized
    hydrated = true

    if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(AUTH_TOKEN_KEY, normalized)
        return
    }

    if (typeof localStorage === 'undefined') return
    localStorage.setItem(AUTH_TOKEN_KEY, normalized)
}

export async function clearAuthToken(): Promise<void> {
    cachedToken = null
    hydrated = true

    try {
        if (Platform.OS !== 'web') {
            await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY)
        } else if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(AUTH_TOKEN_KEY)
        }
    } catch {
        // The in-memory cache is cleared even if storage cleanup fails.
    }
}

export function authHeaders(): Record<string, string> {
    const token = getCachedAuthToken()
    if (token === null || token.length === 0) return {}
    return { Authorization: `Bearer ${token}` }
}

async function readResponseJson(response: Response): Promise<unknown> {
    try {
        const text = await response.text()
        if (text.trim().length === 0) return null
        return JSON.parse(text) as unknown
    } catch {
        return null
    }
}

function extractAuthErrorMessage(body: unknown, response: Response): string {
    const parsed = authErrorSchema.safeParse(body)
    if (parsed.success) {
        const message = parsed.data.message?.trim()
        if (message !== undefined && message.length > 0) return message

        const error = parsed.data.error
        if (typeof error === 'string') {
            const trimmed = error.trim()
            if (trimmed.length > 0) return trimmed
        } else if (error !== undefined) {
            const nested = error.message?.trim()
            if (nested !== undefined && nested.length > 0) return nested
        }

        const code = parsed.data.code?.trim()
        if (code !== undefined && code.length > 0) return code
    }

    const statusText = response.statusText.trim()
    return statusText.length > 0
        ? statusText
        : `Request failed (${String(response.status)})`
}

function extractToken(response: Response, body: unknown): string | null {
    return readAuthTokenHeader(response.headers) ?? readAuthTokenFromBody(body)
}

export async function fetchSession(): Promise<AuthUser | null> {
    const token = getCachedAuthToken() ?? (await loadAuthToken())
    if (token === null) return null

    const response = await fetch(`${API_URL}/api/auth/get-session`, {
        method: 'GET',
        headers: {
            ...authRequestHeaders(),
            Authorization: `Bearer ${token}`,
        },
    })
    const body = await readResponseJson(response)

    if (response.status === 401 || response.status === 403) {
        await clearAuthToken()
        return null
    }

    if (!response.ok) {
        throw new Error(extractAuthErrorMessage(body, response))
    }

    if (body === null) {
        await clearAuthToken()
        return null
    }

    const parsed = sessionResponseSchema.safeParse(body)
    if (!parsed.success) {
        throw new Error('Unexpected session response')
    }

    return parsed.data.user
}

export async function signInEmail(
    email: string,
    password: string
): Promise<AuthUser> {
    const response = await fetch(`${API_URL}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: authRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ email, password }),
    })
    const body = await readResponseJson(response)

    if (!response.ok) {
        throw new Error(extractAuthErrorMessage(body, response))
    }

    const token = extractToken(response, body)
    if (token === null) {
        throw new Error('Sign-in succeeded but no auth token was returned')
    }

    await saveAuthToken(token)
    const user = await fetchSession()
    if (user === null) {
        await clearAuthToken()
        throw new Error('Could not load session after sign-in')
    }

    return user
}

export async function signUpEmail(
    name: string,
    email: string,
    password: string
): Promise<AuthUser> {
    const response = await fetch(`${API_URL}/api/auth/sign-up/email`, {
        method: 'POST',
        headers: authRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ name, email, password }),
    })
    const body = await readResponseJson(response)

    if (!response.ok) {
        throw new Error(extractAuthErrorMessage(body, response))
    }

    const token = extractToken(response, body)
    if (token === null) {
        return signInEmail(email, password)
    }

    await saveAuthToken(token)
    const user = await fetchSession()
    if (user === null) {
        await clearAuthToken()
        throw new Error('Could not load session after sign-up')
    }

    return user
}

export async function signOut(): Promise<void> {
    const token = getCachedAuthToken() ?? (await loadAuthToken())

    try {
        if (token !== null) {
            await fetch(`${API_URL}/api/auth/sign-out`, {
                method: 'POST',
                headers: authRequestHeaders({
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }),
                body: JSON.stringify({}),
            })
        }
    } catch {
        // Local sign-out still succeeds when the API is unreachable.
    } finally {
        await clearAuthToken()
    }
}
