import { oc } from '@orpc/contract'
import { openapi } from '@orpc/openapi'

import { COMMON_ERRORS } from './errors'
import { healthOutputSchema } from './schemas'

export const healthContract = {
    check: oc
        .meta(
            openapi({
                method: 'GET',
                path: '/api/health',
                summary: 'Service health check',
            })
        )
        .errors(COMMON_ERRORS)
        .output(healthOutputSchema),
} as const
