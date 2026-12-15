import {
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native'

import { colors, fontSize, radius, spacing } from '@/theme'

interface ErrorBannerProps {
    message?: string | null
    onDismiss?: () => void
    onRetry?: () => void
    style?: StyleProp<ViewStyle>
}

export function ErrorBanner({
    message,
    onDismiss,
    onRetry,
    style,
}: ErrorBannerProps) {
    if (message === undefined || message === null || message.length === 0) {
        return null
    }

    return (
        <View style={[styles.banner, style]} accessibilityRole="alert">
            <Text style={styles.text}>{message}</Text>
            {onRetry !== undefined ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry"
                    onPress={onRetry}
                    hitSlop={8}
                    style={({ pressed }) => (pressed ? styles.pressed : null)}
                >
                    <Text style={styles.action}>Retry</Text>
                </Pressable>
            ) : null}
            {onDismiss !== undefined ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss error"
                    onPress={onDismiss}
                    hitSlop={8}
                    style={({ pressed }) => (pressed ? styles.pressed : null)}
                >
                    <Text style={styles.dismiss}>×</Text>
                </Pressable>
            ) : null}
        </View>
    )
}

const styles = StyleSheet.create({
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.danger,
        backgroundColor: 'rgba(255, 59, 48, 0.10)',
    },
    text: {
        flex: 1,
        fontSize: fontSize.sm,
        color: colors.danger,
    },
    action: {
        fontSize: fontSize.sm,
        fontWeight: '700',
        color: colors.danger,
    },
    dismiss: {
        fontSize: fontSize.lg,
        lineHeight: 22,
        color: colors.danger,
        fontWeight: '600',
    },
    pressed: {
        opacity: 0.6,
    },
})
