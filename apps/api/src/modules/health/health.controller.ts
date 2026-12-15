import { Controller } from '@nestjs/common'
import { Implement } from '@orpc/nest'
import { implement } from '@orpc/server'

import { healthContract } from '@head-stack/api-contracts'

export function healthResponse(now: Date = new Date()) {
    return {
        status: 'ok' as const,
        timestamp: now.toISOString(),
        service: 'head-stack-api' as const,
    }
}

@Controller()
export class HealthController {
    @Implement(healthContract.check)
    check() {
        return implement(healthContract.check).handler(() => healthResponse())
    }
}
