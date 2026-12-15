import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Pool, PoolClient } from 'pg'

const STATEMENT_BREAKPOINT = '--> statement-breakpoint'

const DEFAULT_MIGRATIONS_FOLDER = fileURLToPath(
    new URL('../migrations', import.meta.url)
)

export interface MigrationFile {
    name: string
    sqlPath: string
}

export interface MigrationResult {
    applied: string[]
    skipped: string[]
}

export async function listMigrationFiles(
    migrationsFolder: string
): Promise<MigrationFile[]> {
    const entries = await readdir(migrationsFolder, { withFileTypes: true })
    const names = entries
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
        .map((entry) => entry.name)
        .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))

    const migrations: MigrationFile[] = []
    for (const name of names) {
        const sqlPath = join(migrationsFolder, name, 'migration.sql')
        try {
            const info = await stat(sqlPath)
            if (!info.isFile()) continue
        } catch {
            continue
        }
        migrations.push({ name, sqlPath })
    }
    return migrations
}

export function splitStatements(sql: string): string[] {
    return sql
        .split(STATEMENT_BREAKPOINT)
        .map((statement) => statement.trim())
        .filter((statement) => statement.length > 0)
}

async function ensureMigrationsTable(client: PoolClient): Promise<void> {
    await client.query(
        'CREATE TABLE IF NOT EXISTS _head_stack_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())'
    )
}

export async function applyMigrations(
    pool: Pool,
    migrationsFolder: string = DEFAULT_MIGRATIONS_FOLDER
): Promise<MigrationResult> {
    const client = await pool.connect()
    try {
        await ensureMigrationsTable(client)
        const existing = await client.query<{ name: string }>(
            'SELECT name FROM _head_stack_migrations'
        )
        const appliedSet = new Set(existing.rows.map((row) => row.name))
        const files = await listMigrationFiles(migrationsFolder)
        const applied: string[] = []
        const skipped: string[] = []

        for (const file of files) {
            if (appliedSet.has(file.name)) {
                skipped.push(file.name)
                continue
            }
            const sql = await readFile(file.sqlPath, 'utf8')
            const statements = splitStatements(sql)
            await client.query('BEGIN')
            try {
                for (const statement of statements) {
                    await client.query(statement)
                }
                await client.query(
                    'INSERT INTO _head_stack_migrations (name) VALUES ($1)',
                    [file.name]
                )
                await client.query('COMMIT')
            } catch (error: unknown) {
                await client.query('ROLLBACK')
                throw error
            }
            applied.push(file.name)
        }

        return { applied, skipped }
    } finally {
        client.release()
    }
}
