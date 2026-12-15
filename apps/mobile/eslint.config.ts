import reactConfig from '@head-stack/config-eslint/react'
import { defineConfig } from '@head-stack/config-eslint'

export default defineConfig([
    {
        ignores: [
            'eslint.config.ts',
            'vitest.config.ts',
            '.expo/**',
            'node_modules/**',
            'dist/**',
        ],
    },
    {
        extends: [
            reactConfig.configs.base({
                internalScopes: ['@head-stack/**'],
                aliasPatterns: ['@/**'],
            }),
        ],
        files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    },
    {
        extends: [reactConfig.configs.test()],
        files: ['src/**/*.spec.ts'],
    },
])
