import { Pool } from 'pg'

import { applyMigrations } from './migrate'

async function main(): Promise<void> {
    const url = process.env.DATABASE_URL?.trim()
    if (!url) {
        process.stderr.write('DATABASE_URL is required to run migrations\n')
        process.exitCode = 1
        return
    }
    const pool = new Pool({ connectionString: url })
    try {
        const result = await applyMigrations(pool)
        process.stdout.write(
            `Migrations applied: ${String(result.applied.length)}, skipped: ${String(result.skipped.length)}\n`
        )
        for (const name of result.applied) {
            process.stdout.write(`  applied ${name}\n`)
        }
    } finally {
        await pool.end()
    }
}

main().catch((error: unknown) => {
    process.stderr.write(
        `Migration failed: ${error instanceof Error ? error.message : String(error)}\n`
    )
    process.exitCode = 1
})
