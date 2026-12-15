import js from '@eslint/js'
import type { Linter } from 'eslint'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export interface BaseConfigOptions {
    readonly internalScopes?: readonly string[]
    readonly aliasPatterns?: readonly string[]
    readonly componentImports?: readonly string[]
}

const sharedLanguageOptions = {
    ecmaVersion: 'latest' as const,
    sourceType: 'module' as const,
    parserOptions: {
        ecmaFeatures: { jsx: true },
    },
    globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2024,
    },
}

const sharedRules: Linter.RulesRecord = {
    'no-console': 'off',
    'no-undef': 'off',
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': [
        'error',
        {
            argsIgnorePattern: '^_',
            varsIgnorePattern: '^_',
            caughtErrors: 'none',
            ignoreRestSiblings: true,
        },
    ],
    '@typescript-eslint/consistent-type-imports': [
        'warn',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
    ],
}

export function createBaseConfig(): Linter.Config[] {
    return tseslint.config(
        js.configs.recommended,
        ...tseslint.configs.recommended,
        {
            files: ['**/*.{ts,tsx,mts,cts,js,mjs,cjs}'],
            languageOptions: sharedLanguageOptions,
            rules: sharedRules,
        }
    ) as Linter.Config[]
}

export function createTestConfig(): Linter.Config[] {
    const rules: Linter.RulesRecord = {
        '@typescript-eslint/no-explicit-any': 'off',
    }
    return tseslint.config({
        files: ['**/*.spec.{ts,tsx}', '**/*.test.{ts,tsx}'],
        rules,
    }) as Linter.Config[]
}
