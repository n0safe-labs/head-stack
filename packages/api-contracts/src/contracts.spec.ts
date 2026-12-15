import { getOpenAPIMeta } from '@orpc/openapi'
import { describe, expect, it } from 'vitest'

import { COMMON_ERRORS, appContract, type AppContract } from './index'

const expectedErrorKeys = Object.keys(COMMON_ERRORS)

describe('appContract', () => {
    it('exposes only the base routers', () => {
        const expected: AppContract = appContract
        expect(Object.keys(expected)).toEqual(['health', 'auth'])
    })

    it('exposes only the base procedures per router', () => {
        expect(Object.keys(appContract.health)).toEqual(['check'])
        expect(Object.keys(appContract.auth)).toEqual(['me'])
    })

    it('exposes contract procedures as non-null objects', () => {
        for (const router of Object.values(appContract)) {
            const procedures = Object.values(router)
            expect(procedures.length).toBeGreaterThan(0)
            for (const procedure of procedures) {
                expect(typeof procedure).toBe('object')
                expect(procedure).not.toBeNull()
            }
        }
    })

    it('declares OpenAPI meta and common errors for each procedure', () => {
        const procedures = [
            {
                procedure: appContract.health.check,
                path: '/api/health',
            },
            {
                procedure: appContract.auth.me,
                path: '/api/me',
            },
        ] as const

        for (const { procedure, path } of procedures) {
            const meta = getOpenAPIMeta(procedure)
            expect(meta?.method).toBe('GET')
            expect(meta?.path).toBe(path)
            expect(Object.keys(procedure['~orpc'].errorMap)).toEqual(
                expectedErrorKeys
            )
        }
    })
})
