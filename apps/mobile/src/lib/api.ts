import { createORPCClient } from '@orpc/client'
import { OpenAPILink } from '@orpc/openapi/fetch'
import Constants from 'expo-constants'
import { Platform } from 'react-native'

import { appContract } from '@head-stack/api-contracts'

import { getCachedAuthToken, loadAuthToken } from './auth'
import { API_URL, APP_VERSION_FALLBACK } from './config'
import { buildMobileHeaders, normalizePlatform } from './headers'

import type { ContractRouterClient } from '@orpc/contract'

const link = new OpenAPILink(appContract, {
    origin: API_URL,
    async fetch(url, init) {
        const headers = new Headers(init.headers)
        const token = getCachedAuthToken() ?? (await loadAuthToken())
        const mobileHeaders = buildMobileHeaders({
            token,
            platform: normalizePlatform(Platform.OS),
            appVersion: Constants.expoConfig?.version ?? APP_VERSION_FALLBACK,
        })

        for (const [key, value] of Object.entries(mobileHeaders)) {
            if (!headers.has(key)) headers.set(key, value)
        }
        if (token !== null) {
            headers.set('Authorization', `Bearer ${token}`)
        }

        return globalThis.fetch(url, { ...init, headers })
    },
})

export const api: ContractRouterClient<typeof appContract> =
    createORPCClient<ContractRouterClient<typeof appContract>>(link)

export const apiClient = api
