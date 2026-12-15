import { authContract } from './auth.contract'
import { healthContract } from './health.contract'

export const appContract = {
    health: healthContract,
    auth: authContract,
} as const

export type AppContract = typeof appContract
