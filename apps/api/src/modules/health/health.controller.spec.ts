import { describe, expect, it } from 'vitest'

import { healthResponse } from './health.controller'

describe('healthResponse', () => {
    it('returns ok status, ISO timestamp and service name', () => {
        const now = new Date('2026-01-02T03:04:05.678Z')
        const response = healthResponse(now)

        expect(response).toEqual({
            status: 'ok',
            timestamp: '2026-01-02T03:04:05.678Z',
            service: 'head-stack-api',
        })
    })

    it('defaults to current time as ISO string', () => {
        const response = healthResponse()
        const parsed = Date.parse(response.timestamp)

        expect(response.status).toBe('ok')
        expect(response.service).toBe('head-stack-api')
        expect(Number.isNaN(parsed)).toBe(false)
        expect(new Date(parsed).toISOString()).toBe(response.timestamp)
    })
})
