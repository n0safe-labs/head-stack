import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { applyMigrations, listMigrationFiles, splitStatements } from './migrate'

import type { Pool } from 'pg'

const migrationsFolder = fileURLToPath(
    new URL('../migrations', import.meta.url)
)

function createFakePool(options?: { failOn?: string; initial?: string[] }) {
    const calls: { text: string; values?: readonly unknown[] }[] = []
    const applied = new Set(options?.initial ?? [])
    let released = false

    const client = {
        query: (text: string, values?: readonly unknown[]) => {
            calls.push({ text, values })
            if (options?.failOn && text.includes(options.failOn)) {
                return Promise.reject(new Error('boom'))
            }
            if (text.startsWith('SELECT name FROM _head_stack_migrations')) {
                return Promise.resolve({
                    rows: [...applied].map((name) => ({ name })),
                })
            }
            if (text.startsWith('INSERT INTO _head_stack_migrations')) {
                const name = values?.[0]
                if (typeof name === 'string') applied.add(name)
                return Promise.resolve({ rows: [] })
            }
            return Promise.resolve({ rows: [] })
        },
        release: () => {
            released = true
        },
    }

    const pool = {
        connect: () => Promise.resolve(client),
    }

    return {
        pool: pool as unknown as Pool,
        calls,
        applied,
        wasReleased: () => released,
    }
}

async function withTempMigrations(
    run: (folder: string) => Promise<void>
): Promise<void> {
    const folder = await mkdtemp(join(tmpdir(), 'head-stack-migrate-'))
    try {
        await run(folder)
    } finally {
        await rm(folder, { recursive: true, force: true })
    }
}

describe('splitStatements', () => {
    it('splits on statement breakpoints, trims and drops empty chunks', () => {
        const sql = [
            '  CREATE TABLE a (id text);  ',
            '--> statement-breakpoint',
            '',
            'CREATE TABLE b (id text);',
            '--> statement-breakpoint',
            '   ',
        ].join('\n')
        expect(splitStatements(sql)).toEqual([
            'CREATE TABLE a (id text);',
            'CREATE TABLE b (id text);',
        ])
    })
})

describe('listMigrationFiles', () => {
    it('finds the baseline migration directory', async () => {
        const files = await listMigrationFiles(migrationsFolder)
        expect(files).toEqual([
            {
                name: '20261214000000_0000_baseline',
                sqlPath: join(
                    migrationsFolder,
                    '20261214000000_0000_baseline',
                    'migration.sql'
                ),
            },
        ])
    })

    it('sorts directories and skips hidden, file and incomplete entries', async () => {
        await withTempMigrations(async (folder) => {
            await mkdir(join(folder, '002_second'))
            await writeFile(
                join(folder, '002_second', 'migration.sql'),
                'SELECT 2;'
            )
            await mkdir(join(folder, '001_first'))
            await writeFile(
                join(folder, '001_first', 'migration.sql'),
                'SELECT 1;'
            )
            await mkdir(join(folder, '.hidden'))
            await writeFile(
                join(folder, '.hidden', 'migration.sql'),
                'SELECT 0;'
            )
            await mkdir(join(folder, '003_empty'))
            await writeFile(join(folder, 'notes.txt'), 'not a migration')

            const files = await listMigrationFiles(folder)
            expect(files.map((file) => file.name)).toEqual([
                '001_first',
                '002_second',
            ])
        })
    })
})

describe('applyMigrations', () => {
    it('applies pending migrations in order and skips already applied ones', async () => {
        await withTempMigrations(async (folder) => {
            await mkdir(join(folder, '001_a'))
            await writeFile(
                join(folder, '001_a', 'migration.sql'),
                'CREATE TABLE a (id text);\n--> statement-breakpoint\nCREATE INDEX a_idx ON a (id);'
            )
            await mkdir(join(folder, '002_b'))
            await writeFile(
                join(folder, '002_b', 'migration.sql'),
                'CREATE TABLE b (id text);'
            )

            const fake = createFakePool()
            const first = await applyMigrations(fake.pool, folder)
            expect(first).toEqual({
                applied: ['001_a', '002_b'],
                skipped: [],
            })
            expect(fake.wasReleased()).toBe(true)
            expect([...fake.applied]).toEqual(['001_a', '002_b'])

            const inserts = fake.calls.filter((call) =>
                call.text.startsWith('INSERT INTO _head_stack_migrations')
            )
            expect(inserts.map((call) => call.values?.[0])).toEqual([
                '001_a',
                '002_b',
            ])
            const beginCount = fake.calls.filter(
                (call) => call.text === 'BEGIN'
            ).length
            const commitCount = fake.calls.filter(
                (call) => call.text === 'COMMIT'
            ).length
            expect(beginCount).toBe(2)
            expect(commitCount).toBe(2)

            const second = await applyMigrations(fake.pool, folder)
            expect(second).toEqual({
                applied: [],
                skipped: ['001_a', '002_b'],
            })
        })
    })

    it('rolls back a failing migration and releases the client', async () => {
        await withTempMigrations(async (folder) => {
            await mkdir(join(folder, '001_bad'))
            await writeFile(
                join(folder, '001_bad', 'migration.sql'),
                'CREATE TABLE ok (id text);\n--> statement-breakpoint\nCREATE TABLE bad (id text);'
            )

            const fake = createFakePool({ failOn: 'CREATE TABLE bad' })
            await expect(applyMigrations(fake.pool, folder)).rejects.toThrow(
                'boom'
            )
            expect(fake.applied.size).toBe(0)
            expect(fake.calls.map((call) => call.text)).toContain('ROLLBACK')
            expect(fake.calls.some((call) => call.text === 'COMMIT')).toBe(
                false
            )
            expect(fake.wasReleased()).toBe(true)
        })
    })
})
