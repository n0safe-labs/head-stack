import { describe, expect, it } from 'vitest'

import { errorMessage, isNotFoundError, isValidEmail } from './errors'

describe('errorMessage', () => {
    it('returns Error message when present', () => {
        expect(errorMessage(new Error('Boom'))).toBe('Boom')
    })

    it('reads message from plain objects and strings', () => {
        expect(errorMessage({ message: 'Object error' })).toBe('Object error')
        expect(errorMessage('String error')).toBe('String error')
    })

    it('falls back for empty or unknown errors', () => {
        expect(errorMessage(new Error('   '))).toBe('Something went wrong')
        expect(errorMessage(null)).toBe('Something went wrong')
        expect(errorMessage(undefined, 'Custom fallback')).toBe(
            'Custom fallback'
        )
        expect(errorMessage({})).toBe('Something went wrong')
    })
})

describe('isNotFoundError', () => {
    it('detects not-found messages', () => {
        expect(isNotFoundError(new Error('Not found'))).toBe(true)
        expect(isNotFoundError(new Error('Request failed with 404'))).toBe(true)
        expect(isNotFoundError(new Error('Forbidden'))).toBe(false)
    })
})

describe('isValidEmail', () => {
    it('accepts basic email addresses', () => {
        expect(isValidEmail('name@example.com')).toBe(true)
        expect(isValidEmail('  name@example.com  ')).toBe(true)
    })

    it('rejects malformed addresses', () => {
        expect(isValidEmail('')).toBe(false)
        expect(isValidEmail('name')).toBe(false)
        expect(isValidEmail('name@example')).toBe(false)
        expect(isValidEmail('name @example.com')).toBe(false)
    })
})
