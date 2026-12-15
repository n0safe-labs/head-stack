import { describe, expect, it } from 'vitest'

import { buildTrustedOrigins } from './config'

describe('buildTrustedOrigins', () => {
    it('combines baseURL, webOrigin and trustedOrigins in order', () => {
        expect(
            buildTrustedOrigins({
                baseURL: 'https://api.example.test',
                webOrigin: 'https://app.example.test',
                trustedOrigins: ['https://admin.example.test'],
            })
        ).toEqual([
            'https://api.example.test',
            'https://app.example.test',
            'https://admin.example.test',
        ])
    })

    it('trims entries, drops empty strings and dedupes preserving first occurrence', () => {
        expect(
            buildTrustedOrigins({
                baseURL: '  https://api.example.test  ',
                webOrigin: '',
                trustedOrigins: [
                    'https://app.example.test',
                    '   ',
                    'https://api.example.test',
                    ' https://app.example.test ',
                    'https://mobile.example.test',
                ],
            })
        ).toEqual([
            'https://api.example.test',
            'https://app.example.test',
            'https://mobile.example.test',
        ])
    })

    it('works without optional origins', () => {
        expect(
            buildTrustedOrigins({ baseURL: 'https://api.example.test' })
        ).toEqual(['https://api.example.test'])
    })
})
