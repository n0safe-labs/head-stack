/**
 * Base URL for the Head Stack API.
 *
 * Defaults to `http://localhost:3001` for local development. Android emulators
 * must use `http://10.0.2.2:3001`; physical devices need the host's LAN IP or
 * an HTTPS URL. Set `EXPO_PUBLIC_API_URL` in the environment (or `.env`) to
 * override.
 */
export const API_URL = (
    process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001'
).replace(/\/+$/, '')

export const APP_VERSION_FALLBACK = '1.0.0'
