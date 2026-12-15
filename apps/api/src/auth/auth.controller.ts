import { Controller } from '@nestjs/common'
import { Implement } from '@orpc/nest'
import { implement } from '@orpc/server'

import { authContract } from '@head-stack/api-contracts'

import { requireSession, sessionUser } from '../orpc/require-session'

@Controller()
export class AuthController {
    @Implement(authContract.me)
    me() {
        return implement(authContract.me)
            .use(requireSession)
            .handler(({ context }) => ({
                user: sessionUser(context),
            }))
    }
}
