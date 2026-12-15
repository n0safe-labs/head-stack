export function errorMessage(
    error: unknown,
    fallback = 'Something went wrong'
): string {
    if (error instanceof Error && error.message.trim().length > 0) {
        return error.message
    }
    if (typeof error === 'object' && error !== null && 'message' in error) {
        const message = error.message
        if (typeof message === 'string' && message.trim().length > 0) {
            return message
        }
    }
    if (typeof error === 'string' && error.trim().length > 0) {
        return error
    }
    return fallback
}

export function isNotFoundError(error: unknown): boolean {
    return /not[\s_-]*found|\b404\b/i.test(errorMessage(error))
}

export function isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}
