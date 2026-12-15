import { oc } from '@orpc/contract'
import { openapi } from '@orpc/openapi'

import { COMMON_ERRORS } from './errors'
import { authMeOutputSchema } from './schemas'

export const authContract = {
    me: oc
        .meta(
            openapi({
                method: 'GET',
                path: '/api/me',
                summary: 'Get the current authenticated user',
            })
        )
        .errors(COMMON_ERRORS)
        .output(authMeOutputSchema),
} as const
