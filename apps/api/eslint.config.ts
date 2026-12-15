import nestjsConfig from '@head-stack/config-eslint/nestjs'
import { defineConfig } from '@head-stack/config-eslint'

export default defineConfig([
    {
        ignores: [
            'eslint.config.ts',
            'vitest.config.mts',
            'dist/**',
            'node_modules/**',
        ],
    },
    {
        extends: [
            nestjsConfig.configs.base({
                internalScopes: ['@head-stack/**'],
                aliasPatterns: ['@/**'],
            }),
        ],
        files: ['src/**/*.ts'],
        rules: {
            '@typescript-eslint/no-empty-object-type': [
                'error',
                { allowInterfaces: 'with-single-extends' },
            ],
        },
    },
    {
        extends: [
            nestjsConfig.configs.test({
                internalScopes: ['@head-stack/**'],
                aliasPatterns: ['@/**'],
            }),
        ],
        files: ['src/**/*.spec.ts'],
    },
])
