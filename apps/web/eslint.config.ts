import nextConfig from '@head-stack/config-eslint/nextjs'
import { defineConfig } from '@head-stack/config-eslint'

const options = {
    internalScopes: ['@head-stack/**'],
    aliasPatterns: ['@/**'],
    componentImports: ['^@head-stack/ui'],
} as const

export default defineConfig([
    {
        ignores: [
            'eslint.config.ts',
            'next.config.ts',
            'vitest.config.ts',
            'postcss.config.mjs',
            '.next/**',
            'node_modules/**',
            'next-env.d.ts',
        ],
    },
    {
        extends: [nextConfig.configs.base(options)],
        files: ['src/**/*.{ts,tsx}'],
    },
    {
        extends: [nextConfig.configs.test(options)],
        files: ['src/**/*.spec.{ts,tsx}'],
    },
])
