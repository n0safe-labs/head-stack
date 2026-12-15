import { createORPCClient } from '@orpc/client'
import { OpenAPILink } from '@orpc/openapi/fetch'
import { createTanstackQueryUtils } from '@orpc/tanstack-query'

import { appContract } from '@head-stack/api-contracts'

import type { ContractRouterClient } from '@orpc/contract'

const link = new OpenAPILink(appContract, {
    origin:
        typeof window === 'undefined'
            ? 'http://localhost:3001'
            : window.location.origin,
    fetch(url, init) {
        return fetch(url, { ...init, credentials: 'include' })
    },
})

export const orpcClient =
    createORPCClient<ContractRouterClient<typeof appContract>>(link)

export const orpc = createTanstackQueryUtils(orpcClient)
