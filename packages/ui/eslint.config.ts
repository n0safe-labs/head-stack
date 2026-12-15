import libraryConfig from '@head-stack/config-eslint/library'
import { defineConfig } from '@head-stack/config-eslint'

export default defineConfig([
    {
        ignores: [
            'eslint.config.ts',
            'vitest.config.ts',
            'dist/**',
            'node_modules/**',
        ],
    },
    {
        extends: [
            libraryConfig.configs.base({
                internalScopes: ['@head-stack/**'],
                aliasPatterns: ['@/**'],
            }),
        ],
        files: ['src/**/*.{ts,tsx}'],
    },
    {
        extends: [libraryConfig.configs.test()],
        files: ['src/**/*.spec.ts'],
    },
])
