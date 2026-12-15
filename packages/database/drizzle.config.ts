import { defineConfig } from 'drizzle-kit'

export default defineConfig({
    schema: './src/schema/index.ts',
    out: './migrations',
    dialect: 'postgresql',
    dbCredentials: {
        url:
            process.env.DATABASE_URL ??
            'postgres://headstack:headstack@localhost:5432/headstack',
    },
})
