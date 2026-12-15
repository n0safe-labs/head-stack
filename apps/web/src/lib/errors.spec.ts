import { describe, expect, it } from 'vitest'

import { errorMessage } from './errors'

describe('errorMessage', () => {
    it('formats message and code', () => {
        expect(
            errorMessage({ message: 'Not allowed', code: 'FORBIDDEN' })
        ).toBe('Not allowed (FORBIDDEN)')
    })

    it('uses message only', () => {
        expect(errorMessage({ message: 'Invalid request' })).toBe(
            'Invalid request'
        )
    })

    it('uses code only', () => {
        expect(errorMessage({ code: 'UNAUTHORIZED' })).toBe('UNAUTHORIZED')
    })

    it('uses Error message', () => {
        expect(errorMessage(new Error('Network down'))).toBe('Network down')
    })

    it('uses string error', () => {
        expect(errorMessage('Request failed')).toBe('Request failed')
    })

    it('falls back for unknown values', () => {
        expect(errorMessage(null)).toBe('Something went wrong')
        expect(errorMessage({})).toBe('Something went wrong')
        expect(errorMessage(42)).toBe('Something went wrong')
    })
})
