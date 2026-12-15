export const colors = {
    background: '#F2F2F7',
    surface: '#FFFFFF',
    surfaceMuted: '#E5E5EA',
    text: '#1C1C1E',
    textMuted: '#6C6C70',
    border: '#D1D1D6',
    primary: '#0A84FF',
    primaryText: '#FFFFFF',
    danger: '#FF3B30',
    success: '#34C759',
    warning: '#FF9500',
    muted: '#8E8E93',
    overlay: 'rgba(0,0,0,0.35)',
} as const

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
} as const

export const radius = {
    sm: 8,
    md: 12,
    lg: 16,
    pill: 999,
} as const

export const fontSize = {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 28,
} as const

export const shadow = {
    card: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,
    },
} as const
