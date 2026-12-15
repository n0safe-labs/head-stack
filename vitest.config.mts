import { defineConfig } from 'vitest/config'
import { createBaseConfig } from '@n0safe-labs/config-vitest/base'

export default defineConfig(
    createBaseConfig({
        test: {
            projects: [
                'apps/**/vitest.config.{ts,mts}',
                'packages/**/vitest.config.{ts,mts}',
            ],
        },
    })
)
