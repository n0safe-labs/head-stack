import path from 'node:path'
import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    esbuild: false,
    oxc: false,
    plugins: [
        swc.vite({
            jsc: {
                target: 'es2022',
                parser: {
                    syntax: 'typescript',
                    decorators: true,
                },
                transform: {
                    legacyDecorator: true,
                    decoratorMetadata: true,
                },
            },
        }),
    ],
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, './src'),
        },
    },
    test: {
        globals: true,
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        exclude: ['node_modules', 'dist'],
        server: {
            deps: {
                inline: true,
            },
        },
    },
})
