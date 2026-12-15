import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const REQUIRED_DIRS = [
    'tooling/config-eslint',
    'packages/database',
    'packages/auth',
    'packages/api-contracts',
    'packages/ui',
    'apps/api',
    'apps/web',
    'apps/mobile',
]

const REQUIRED_AGENTS = [
    'base-manager',
    'bootstrap-manager',
    'legacy-migration-manager',
    'backend-manager',
    'plugin-manager',
    'web-manager',
    'mobile-manager',
    'sync-manager',
    'quality-docs-manager',
]

const REQUIRED_FILES = [
    'package.json',
    'turbo.json',
    'bunfig.toml',
    'docs/architecture/base-contract.md',
    'docs/guides/create-product.md',
    'docs/guides/manager-playbook.md',
    'README.md',
    'AGENTS.md',
    ...REQUIRED_AGENTS.map((name) => `.opencode/agents/${name}.md`),
]

const REQUIRED_WORKSPACES = ['apps', 'packages', 'tooling', 'vendor']
const REQUIRED_SCRIPTS = ['dev', 'check', 'db:up', 'db:migrate', 'check:base', 'init:product']
const FORBIDDEN_LOCKFILES = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']
const FORBIDDEN_PASSTHROUGH = ['HOME', 'BUN_INSTALL', 'TMPDIR']
const FORBIDDEN_DEPENDS_ON = ['^test', '^lint', '^type-check']

const SKIP_DIRS = new Set([
    'node_modules',
    'dist',
    '.next',
    '.expo',
    'coverage',
    '.turbo',
    'vendor',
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

const REMNANT_PATTERNS: Array<{ label: string; regex: RegExp }> = [
    { label: '@deployer/', regex: /@deployer\//i },
    { label: '@pinpoint/', regex: /@pinpoint\//i },
    { label: 'com.pinpoint', regex: /com\.pinpoint/i },
    { label: 'pinpoint-', regex: /pinpoint-/i },
]

type FailureGroup = { check: string; messages: string[] }

async function statSafe(filePath: string) {
    try {
        return await stat(filePath)
    } catch {
        return null
    }
}

async function isDir(filePath: string): Promise<boolean> {
    const info = await statSafe(filePath)
    return info?.isDirectory() ?? false
}

async function isFile(filePath: string): Promise<boolean> {
    const info = await statSafe(filePath)
    return info?.isFile() ?? false
}

async function pathExists(filePath: string): Promise<boolean> {
    return (await statSafe(filePath)) !== null
}

async function readTextSafe(filePath: string): Promise<string | null> {
    try {
        return await readFile(filePath, 'utf8')
    } catch {
        return null
    }
}

async function parseJsonFile(filePath: string): Promise<unknown | null> {
    const raw = await readTextSafe(filePath)
    if (raw === null) return null
    try {
        return JSON.parse(raw)
    } catch {
        return null
    }
}

async function walkFiles(
    dir: string,
    options: { skipDirs?: Set<string>; filter?: (rel: string) => boolean } = {}
): Promise<string[]> {
    const skipDirs = options.skipDirs ?? SKIP_DIRS
    const out: string[] = []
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
                if (skipDirs.has(entry.name)) continue
                await visit(abs)
            } else if (entry.isFile()) {
                if (!options.filter || options.filter(rel)) out.push(rel)
            }
        }
    }
    await visit(dir)
    return out.sort()
}

function workspaceEntryMatches(entry: unknown, folder: string): boolean {
    if (typeof entry !== 'string') return false
    const normalized = entry.trim().replace(/^\.\//, '').replace(/\/+$/, '')
    return (
        normalized === folder ||
        normalized === `${folder}/*` ||
        normalized === `${folder}/**`
    )
}

async function checkRequiredPaths(messages: string[]): Promise<void> {
    for (const dir of REQUIRED_DIRS) {
        if (!(await isDir(path.join(repoRoot, dir)))) {
            messages.push(`missing required directory: ${dir}`)
        }
    }
    for (const file of REQUIRED_FILES) {
        if (!(await isFile(path.join(repoRoot, file)))) {
            messages.push(`missing required file: ${file}`)
        }
    }
}

async function checkRootPackage(messages: string[]): Promise<void> {
    const pkg = (await parseJsonFile(path.join(repoRoot, 'package.json'))) as
        | Record<string, unknown>
        | null
    if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) {
        messages.push('package.json is missing or invalid JSON')
        return
    }
    const workspaces = pkg.workspaces as Record<string, unknown> | undefined
    const packages = workspaces?.packages
    if (!Array.isArray(packages)) {
        messages.push('package.json workspaces.packages is missing or not an array')
    } else {
        for (const folder of REQUIRED_WORKSPACES) {
            if (!packages.some((entry) => workspaceEntryMatches(entry, folder))) {
                messages.push(`package.json workspaces.packages missing ${folder}/**`)
            }
        }
    }
    const scripts = pkg.scripts as Record<string, unknown> | undefined
    if (!scripts || typeof scripts !== 'object' || Array.isArray(scripts)) {
        messages.push('package.json scripts is missing or not an object')
    } else {
        for (const script of REQUIRED_SCRIPTS) {
            if (typeof scripts[script] !== 'string') {
                messages.push(`package.json scripts missing "${script}"`)
            }
        }
    }
}

async function checkLockfiles(messages: string[]): Promise<void> {
    for (const lockfile of FORBIDDEN_LOCKFILES) {
        if (await pathExists(path.join(repoRoot, lockfile))) {
            messages.push(`forbidden alternate lockfile exists: ${lockfile}`)
        }
    }
}

async function checkBunfig(messages: string[]): Promise<void> {
    const raw = await readTextSafe(path.join(repoRoot, 'bunfig.toml'))
    if (raw === null) {
        messages.push('bunfig.toml is missing or unreadable')
        return
    }
    let section = ''
    let isolated = false
    for (const rawLine of raw.split(/\r?\n/)) {
        const line = rawLine.replace(/#.*$/, '').trim()
        if (!line) continue
        const sectionMatch = line.match(/^\[([^\]]+)\]$/)
        if (sectionMatch) {
            section = sectionMatch[1]!.trim()
            continue
        }
        if (section !== 'install') continue
        const linkerMatch = line.match(/^linker\s*=\s*["']?([^"'\s]+)["']?$/)
        if (linkerMatch && linkerMatch[1] === 'isolated') isolated = true
    }
    if (!isolated) {
        messages.push('bunfig.toml [install] missing linker = "isolated"')
    }
}

async function checkTurbo(messages: string[]): Promise<void> {
    const turbo = (await parseJsonFile(path.join(repoRoot, 'turbo.json'))) as
        | Record<string, unknown>
        | null
    if (!turbo || typeof turbo !== 'object' || Array.isArray(turbo)) {
        messages.push('turbo.json is missing or invalid JSON')
        return
    }
    const passThrough = turbo.globalPassThroughEnv
    if (!Array.isArray(passThrough)) {
        messages.push('turbo.json globalPassThroughEnv is missing or not an array')
    } else {
        for (const envName of FORBIDDEN_PASSTHROUGH) {
            if (!passThrough.includes(envName)) {
                messages.push(`turbo.json globalPassThroughEnv missing ${envName}`)
            }
        }
    }
    const tasks = turbo.tasks
    if (tasks && typeof tasks === 'object' && !Array.isArray(tasks)) {
        for (const [taskName, taskConfig] of Object.entries(tasks)) {
            if (!taskConfig || typeof taskConfig !== 'object' || Array.isArray(taskConfig)) {
                continue
            }
            const dependOn = (taskConfig as Record<string, unknown>).dependOn
            if (!Array.isArray(dependOn)) continue
            for (const dep of dependOn) {
                if (typeof dep !== 'string') continue
                if (FORBIDDEN_DEPENDS_ON.some((prefix) => dep.startsWith(prefix))) {
                    messages.push(`turbo.json task "${taskName}" dependOn has "${dep}"`)
                }
            }
        }
    }
}

function isSkippedForRemnantScan(rel: string): boolean {
    if (rel === 'docs' || rel.startsWith('docs/')) return true
    if (rel === '.opencode' || rel.startsWith('.opencode/')) return true
    if (rel === 'README.md' || rel === 'AGENTS.md') return true
    if (rel === 'scripts/init-product.ts' || rel === 'scripts/check-base.ts') return true
    if (rel === 'bun.lock' || rel === 'bun.lockb') return true
    if (rel.endsWith('.md') && (rel === 'README.md' || rel === 'AGENTS.md')) return true
    return false
}

async function checkForbiddenRemnants(messages: string[]): Promise<void> {
    const candidateRelPaths: string[] = []

    for (const dir of ['apps', 'packages', 'tooling', 'infra', '.github', '.husky']) {
        const abs = path.join(repoRoot, dir)
        if (!(await isDir(abs))) continue
        const files = await walkFiles(abs, {
            filter: (rel) => !isSkippedForRemnantScan(rel),
        })
        candidateRelPaths.push(...files)
    }

    const rootFiles = [
        'package.json',
        'turbo.json',
        'bunfig.toml',
        '.env.example',
        'docker-compose.yml',
        '.npmrc',
        'prettier.config.ts',
        'tsconfig.json',
        'vitest.config.mts',
    ]
    for (const file of rootFiles) {
        if (await isFile(path.join(repoRoot, file))) {
            candidateRelPaths.push(file)
        }
    }

    const uniquePaths = [...new Set(candidateRelPaths)].sort()
    let scanned = 0
    for (const rel of uniquePaths) {
        if (isSkippedForRemnantScan(rel)) continue
        if (BINARY_EXTENSIONS.has(path.extname(rel).toLowerCase())) continue
        const abs = path.join(repoRoot, rel)
        let buffer
        try {
            buffer = await readFile(abs)
        } catch {
            continue
        }
        if (buffer.includes(0)) continue
        scanned++
        const lines = buffer.toString('utf8').split(/\r?\n/)
        for (let index = 0; index < lines.length; index++) {
            const line = lines[index]!
            for (const pattern of REMNANT_PATTERNS) {
                if (pattern.regex.test(line)) {
                    const snippet = line.trim().slice(0, 120)
                    messages.push(
                        `${rel}:${index + 1}: matched ${pattern.label}: ${snippet}`
                    )
                }
            }
        }
    }

    if (await pathExists(path.join(repoRoot, 'apps/api/tier'))) {
        messages.push('forbidden legacy tier layout exists: apps/api/tier')
    }
    // scanned count is reported on the success line via closure below
    lastRemnantScanCount = scanned
}

let lastRemnantScanCount = 0

async function collectWorkspacePackageFiles(): Promise<string[]> {
    const files: string[] = []
    for (const dir of ['apps', 'packages', 'tooling']) {
        const abs = path.join(repoRoot, dir)
        if (!(await isDir(abs))) continue
        const found = await walkFiles(abs, {
            skipDirs: SKIP_DIRS,
            filter: (rel) => path.basename(rel) === 'package.json',
        })
        files.push(...found)
    }
    return files.sort()
}

async function checkScopeConsistency(messages: string[]): Promise<string> {
    const rootPkg = (await parseJsonFile(path.join(repoRoot, 'package.json'))) as
        | Record<string, unknown>
        | null
    const rootName = rootPkg?.name
    if (typeof rootName !== 'string' || rootName.length === 0) {
        messages.push('root package.json has no valid name for scope derivation')
        return ''
    }
    const expectedPrefix = `@${rootName}/`
    const packageFiles = await collectWorkspacePackageFiles()
    if (packageFiles.length === 0) {
        messages.push('no workspace package.json files found under apps/, packages/, tooling/')
        return ''
    }
    for (const rel of packageFiles) {
        const pkg = (await parseJsonFile(path.join(repoRoot, rel))) as
            | Record<string, unknown>
            | null
        if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) {
            messages.push(`${rel}: invalid JSON`)
            continue
        }
        const name = pkg.name
        if (typeof name !== 'string' || !name.startsWith(expectedPrefix)) {
            messages.push(
                `${rel}: package name ${JSON.stringify(name ?? null)} does not start with ${expectedPrefix}`
            )
        }
    }
    return `${expectedPrefix}* (${packageFiles.length} packages)`
}

async function main(): Promise<void> {
    const failures: FailureGroup[] = []
    let passed = 0
    let total = 0

    async function runCheck(
        label: string,
        fn: (messages: string[]) => Promise<string | void>
    ) {
        total++
        const messages: string[] = []
        const detail = await fn(messages)
        if (messages.length === 0) {
            passed++
            console.log(detail ? `ok ${label} (${detail})` : `ok ${label}`)
        } else {
            failures.push({ check: label, messages })
        }
    }

    await runCheck('required paths', checkRequiredPaths)
    await runCheck('root package.json', checkRootPackage)
    await runCheck('lockfiles', checkLockfiles)
    await runCheck('bunfig isolated linker', checkBunfig)
    await runCheck('turbo config', checkTurbo)
    await runCheck('forbidden remnants scan', async (messages) => {
        await checkForbiddenRemnants(messages)
        if (messages.length === 0) return `${lastRemnantScanCount} files scanned`
    })
    await runCheck('scope consistency', checkScopeConsistency)

    if (failures.length > 0) {
        for (const group of failures) {
            console.error(`fail ${group.check}`)
            for (const message of group.messages) {
                console.error(`  - ${message}`)
            }
        }
        console.error(
            `base contract FAILED (${failures.length} of ${total} checks failed, ${passed} passed)`
        )
        process.exitCode = 1
        return
    }

    console.log(`base contract OK (${total} checks)`)
}

main().catch((error: unknown) => {
    console.error('check-base failed:', error instanceof Error ? error.message : String(error))
    process.exitCode = 1
})
