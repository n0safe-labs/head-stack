import { describe, expect, it } from 'vitest'

import {
    buildMobileHeaders,
    normalizePlatform,
    readAuthTokenFromBody,
    readAuthTokenHeader,
} from './headers'

describe('normalizePlatform', () => {
    it('normalizes supported platforms', () => {
        expect(normalizePlatform('ios')).toBe('ios')
        expect(normalizePlatform('iOS')).toBe('ios')
        expect(normalizePlatform(' android ')).toBe('android')
        expect(normalizePlatform('web')).toBe('web')
    })

    it('falls back to web for unknown platforms', () => {
        expect(normalizePlatform('windows')).toBe('web')
        expect(normalizePlatform('macos')).toBe('web')
        expect(normalizePlatform('')).toBe('web')
    })
})

describe('buildMobileHeaders', () => {
    it('always includes platform, version and accept headers', () => {
        expect(
            buildMobileHeaders({
                platform: 'ios',
                appVersion: '1.2.3',
            })
        ).toEqual({
            'x-head-stack-platform': 'ios',
            'x-head-stack-app-version': '1.2.3',
            Accept: 'application/json',
        })
    })

    it('adds Authorization when a token is present', () => {
        expect(
            buildMobileHeaders({
                token: '  secret-token  ',
                platform: 'android',
                appVersion: '1.2.3',
            })
        ).toEqual({
            'x-head-stack-platform': 'android',
            'x-head-stack-app-version': '1.2.3',
            Accept: 'application/json',
            Authorization: 'Bearer secret-token',
        })
    })

    it('omits Authorization for missing, empty or whitespace tokens', () => {
        for (const token of [undefined, null, '', '   ']) {
            const headers = buildMobileHeaders({
                token,
                platform: 'web',
                appVersion: '1.0.0',
            })
            expect(headers.Authorization).toBeUndefined()
            expect('Authorization' in headers).toBe(false)
        }
    })
})

describe('readAuthTokenHeader', () => {
    it('reads set-auth-token case-insensitively and trims it', () => {
        const headers = new Headers()
        headers.set('Set-Auth-Token', '  token-123  ')
        expect(readAuthTokenHeader(headers)).toBe('token-123')
        expect(
            readAuthTokenHeader({
                get: (name) =>
                    name.toLowerCase() === 'set-auth-token'
                        ? '  mock-token '
                        : null,
            })
        ).toBe('mock-token')
    })

    it('returns null when the header is missing or empty', () => {
        expect(readAuthTokenHeader(new Headers())).toBeNull()
        expect(readAuthTokenHeader({ get: () => '   ' })).toBeNull()
        expect(readAuthTokenHeader({ get: () => null })).toBeNull()
    })
})

describe('readAuthTokenFromBody', () => {
    it('reads and trims a string token from a plain object body', () => {
        expect(readAuthTokenFromBody({ token: '  body-token  ' })).toBe(
            'body-token'
        )
    })

    it('returns null for invalid or missing tokens', () => {
        expect(readAuthTokenFromBody(null)).toBeNull()
        expect(readAuthTokenFromBody(undefined)).toBeNull()
        expect(readAuthTokenFromBody('token')).toBeNull()
        expect(readAuthTokenFromBody(['token'])).toBeNull()
        expect(readAuthTokenFromBody({ token: 42 })).toBeNull()
        expect(readAuthTokenFromBody({ token: '   ' })).toBeNull()
        expect(readAuthTokenFromBody({})).toBeNull()
    })
})
