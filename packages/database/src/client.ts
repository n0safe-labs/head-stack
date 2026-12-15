import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

export function createDatabase(url: string) {
    if (url.trim().length === 0) {
        throw new Error('DATABASE_URL must be a non-empty connection string')
    }
    const pool = new Pool({ connectionString: url })
    const db = drizzle({ client: pool })
    return {
        db,
        pool,
        close: async () => {
            await pool.end()
        },
    }
}

export type DatabaseClient = ReturnType<typeof createDatabase>
export type HeadStackDatabase = DatabaseClient['db']
