import { Inject, Injectable, type NestMiddleware } from '@nestjs/common'

import { fromNodeHeaders, type HeadStackAuth } from '@head-stack/auth'

import { AUTH } from './auth.token'

import type { NextFunction, Request, Response } from 'express'

@Injectable()
export class SessionMiddleware implements NestMiddleware {
    constructor(@Inject(AUTH) private readonly auth: HeadStackAuth) {}

    async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
        const hasCredentials = Boolean(
            req.headers.cookie ?? req.headers.authorization
        )
        req.session = hasCredentials
            ? ((await this.auth.api.getSession({
                  headers: fromNodeHeaders(req.headers),
              })) ?? null)
            : null
        req.user = req.session?.user

        next()
    }
}
