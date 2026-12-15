import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { getTableName } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { describe, expect, it } from 'vitest'

import { splitStatements } from './migrate'
import * as schema from './schema'

const baselinePath = fileURLToPath(
    new URL(
        '../migrations/20261214000000_0000_baseline/migration.sql',
        import.meta.url
    )
)

const expectedTables = [
    [schema.user, 'user'],
    [schema.session, 'session'],
    [schema.account, 'account'],
    [schema.verification, 'verification'],
] as const

function tableBlock(sql: string, tableName: string): string {
    const pattern = new RegExp(
        `CREATE TABLE "${tableName}" \\(([\\s\\S]*?)\\n\\);`
    )
    const match = pattern.exec(sql)
    if (!match?.[1]) {
        throw new Error(`Missing CREATE TABLE for ${tableName}`)
    }
    return match[1]
}

describe('database schema', () => {
    it('exports the expected auth tables and authSchema map', () => {
        expect(schema.authSchema).toEqual({
            user: schema.user,
            session: schema.session,
            account: schema.account,
            verification: schema.verification,
        })
    })

    it('names all expected tables', () => {
        const names = expectedTables.map(([table]) => getTableName(table))
        expect(names).toEqual(expectedTables.map(([, name]) => name))
        expect(new Set(names).size).toBe(4)
    })

    it('keeps the baseline migration aligned with tables, columns, indexes, constraints', async () => {
        const sql = await readFile(baselinePath, 'utf8')
        const statements = splitStatements(sql)
        expect(statements.length).toBeGreaterThan(4)
        for (const statement of statements) {
            expect(statement.length).toBeGreaterThan(0)
        }

        const sqlTables = new Set(
            [...sql.matchAll(/CREATE TABLE "([^"]+)"/g)].map(
                (match) => match[1]
            )
        )
        expect(sqlTables.size).toBe(4)
        expect([...sqlTables].sort()).toEqual(
            expectedTables.map(([, name]) => name).sort()
        )

        for (const [table, name] of expectedTables) {
            const block = tableBlock(sql, name)
            const config = getTableConfig(table)
            for (const column of config.columns) {
                expect(block).toContain(`"${column.name}" `)
            }
            for (const index of config.indexes) {
                expect(sql).toContain(
                    `INDEX "${String(index.config.name)}" ON "${name}"`
                )
            }
            for (const unique of config.uniqueConstraints) {
                expect(block).toContain(
                    `CONSTRAINT "${String(unique.name)}" UNIQUE`
                )
            }
            for (const check of config.checks) {
                expect(block).toContain(`CONSTRAINT "${check.name}" CHECK`)
            }
        }

        const sqlIndexes = [...sql.matchAll(/CREATE INDEX "([^"]+)"/g)].map(
            (match) => match[1]
        )
        expect(sqlIndexes).toEqual([
            'session_user_id_idx',
            'account_user_id_idx',
            'verification_identifier_idx',
        ])
    })
})
