import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const USAGE =
    'Usage: bun scripts/init-product.ts <product-name> [--title "Product Title"] [--scope @scope] [--dry-run]'

const SKIP_DIRS = new Set([
    '.git',
    'node_modules',
    'dist',
    '.next',
    '.expo',
    'coverage',
    '.turbo',
    'vendor',
])

const SKIP_RELATIVE_DIRS = new Set(['docs', '.opencode'])

const SKIP_FILES = new Set([
    'bun.lock',
    'scripts/init-product.ts',
    'scripts/check-base.ts',
])

const BINARY_EXTENSIONS = new Set([
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.webp',
    '.ico',
    '.icns',
    '.pdf',
    '.woff',
    '.woff2',
    '.ttf',
    '.otf',
    '.eot',
    '.zip',
    '.gz',
    '.tgz',
    '.bz2',
    '.xz',
    '.mp3',
    '.mp4',
    '.mov',
    '.webm',
    '.wav',
    '.wasm',
    '.node',
    '.so',
    '.dylib',
    '.dll',
    '.exe',
    '.jar',
    '.class',
    '.sqlite',
    '.db',
    '.lockb',
])

const PRODUCT_NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/
const SCOPE_PATTERN = /^@[a-z][a-z0-9]*(-[a-z0-9]+)*$/

function fail(message: string): never {
    console.error(message)
    process.exit(1)
}

function parseArgs(argv: string[]) {
    let name: string | undefined
    let title: string | undefined
    let scope: string | undefined
    let dryRun = false

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i]!
        if (arg === '--dry-run') {
            dryRun = true
        } else if (arg === '--title' || arg === '--scope') {
            const value = argv[++i]
            if (value === undefined || value.startsWith('--')) {
                fail(`error: ${arg} requires a value\n${USAGE}`)
            }
            if (arg === '--title') title = value
            else scope = value
        } else if (arg.startsWith('--title=')) {
            const value = arg.slice('--title='.length)
            if (!value) fail(`error: --title requires a value\n${USAGE}`)
            title = value
        } else if (arg.startsWith('--scope=')) {
            const value = arg.slice('--scope='.length)
            if (!value) fail(`error: --scope requires a value\n${USAGE}`)
            scope = value
        } else if (arg.startsWith('-')) {
            fail(`error: unknown flag ${arg}\n${USAGE}`)
        } else if (name === undefined) {
            name = arg
        } else {
            fail(`error: unexpected extra argument ${arg}\n${USAGE}`)
        }
    }

    if (name === undefined) fail(`error: missing product name\n${USAGE}`)
    return { name, title, scope, dryRun }
}

function validateArgs(input: {
    name: string
    title?: string
    scope?: string
    dryRun: boolean
}) {
    if (
        input.name.length < 2 ||
        input.name.length > 40 ||
        !PRODUCT_NAME_PATTERN.test(input.name)
    ) {
        fail(
            `error: invalid product name "${input.name}" — use kebab-case (lowercase letters/digits, single hyphens), 2-40 chars, e.g. demo-app`
        )
    }
    const scope = input.scope ?? `@${input.name}`
    if (!SCOPE_PATTERN.test(scope)) {
        fail(
            `error: invalid scope "${scope}" — must match ${SCOPE_PATTERN.source} (e.g. @demo-app)`
        )
    }
    const compact = input.name.replaceAll('-', '')
    const defaultTitle = input.name
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    const title = input.title ?? defaultTitle
    return { name: input.name, title, scope, compact, dryRun: input.dryRun }
}

async function walkAllFiles(): Promise<string[]> {
    const files: string[] = []
    async function visit(current: string) {
        let entries
        try {
            entries = await readdir(current, { withFileTypes: true })
        } catch {
            return
        }
        for (const entry of entries) {
            const abs = path.join(current, entry.name)
            const rel = path.relative(repoRoot, abs).split(path.sep).join('/')
            if (entry.isDirectory()) {
                if (SKIP_DIRS.has(entry.name)) continue
                if (SKIP_RELATIVE_DIRS.has(rel)) continue
                await visit(abs)
            } else if (entry.isFile()) {
                files.push(rel)
            }
        }
    }
    await visit(repoRoot)
    return files.sort()
}

async function main(): Promise<void> {
    const parsed = parseArgs(process.argv.slice(2))
    const { name, title, scope, compact, dryRun } = validateArgs(parsed)

    const upstreamTokens = [
        'N0SAFE-LABS/head-stack',
        'N0SAFE-LABS/headstack',
        'head-stack.git',
    ]
    const placeholders = upstreamTokens.map((_, index) => `@@UPSTREAM_${index}@@`)
    const protectedTokens = [...upstreamTokens]
        .map((token, index) => ({ token, placeholder: placeholders[index]! }))
        .sort((a, b) => b.token.length - a.token.length)

    const allFiles = await walkAllFiles()
    const changed: string[] = []

    for (const rel of allFiles) {
        if (SKIP_FILES.has(rel)) continue
        if (BINARY_EXTENSIONS.has(path.extname(rel).toLowerCase())) continue
        const abs = path.join(repoRoot, rel)
        let buffer
        try {
            buffer = await readFile(abs)
        } catch {
            continue
        }
        if (buffer.includes(0)) continue
        const original = buffer.toString('utf8')

        let next = original
        for (const { token, placeholder } of protectedTokens) {
            next = next.replaceAll(token, () => placeholder)
        }
        next = next
            .replaceAll('@head-stack/', () => `${scope}/`)
            .replaceAll('Head Stack', () => title)
            .replaceAll('head-stack', () => name)
            .replaceAll('headstack', () => compact)
        for (const { token, placeholder } of protectedTokens) {
            next = next.replaceAll(placeholder, () => token)
        }

        if (next === original) continue
        changed.push(rel)
        if (dryRun) {
            console.log(`would update ${rel}`)
        } else {
            await writeFile(abs, next, 'utf8')
            console.log(`updated ${rel}`)
        }
    }

    if (dryRun) {
        console.log(`summary: ${changed.length} files would change (dry run, no files written)`)
    } else {
        console.log(`summary: ${changed.length} files updated`)
    }

    console.log('Next steps:')
    console.log('  1. Add the workspace catalog entry/dependencies for the product as needed.')
    console.log(`  2. Link workspace tooling: bun run ws link on ${name}`)
    console.log('  3. Install dependencies: bun install')
    console.log('  4. Update product docs/roadmap (docs/ stays upstream base guidance).')
    console.log('  5. Use bootstrap-manager to start product bootstrap.')
}

main().catch((error: unknown) => {
    console.error('init-product failed:', error instanceof Error ? error.message : String(error))
    process.exitCode = 1
})
