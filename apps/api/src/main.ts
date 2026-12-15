import 'reflect-metadata'

import { createApp } from './app.factory'
import { APP_CONFIG } from './config/database.module'

import type { Env } from './config/env'

const app = await createApp()
const config = app.get<Env>(APP_CONFIG)
await app.listen(config.PORT, '0.0.0.0')

const baseUrl = `http://localhost:${String(config.PORT)}`
console.log(`Head Stack API listening on ${baseUrl}`)
console.log(`  API base    ${baseUrl}/api`)
console.log(`  Better Auth ${baseUrl}/api/auth`)
console.log(`  Health      ${baseUrl}/api/health`)
