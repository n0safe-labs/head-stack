function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
}

export function errorMessage(error: unknown): string {
    if (isRecord(error)) {
        const message =
            typeof error.message === 'string' && error.message.length > 0
                ? error.message
                : null
        const code =
            typeof error.code === 'string' && error.code.length > 0
                ? error.code
                : null
        if (message && code) return `${message} (${code})`
        if (message) return message
        if (code) return code
    }
    if (error instanceof Error && error.message.length > 0) {
        return error.message
    }
    if (typeof error === 'string' && error.length > 0) return error
    return 'Something went wrong'
}
