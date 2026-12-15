import { StyleSheet, Text, View } from 'react-native'

import { Button } from '@/components/Button'
import { colors, fontSize, spacing } from '@/theme'

import type { ReactNode } from 'react'

interface EmptyStateProps {
    title: string
    message?: string
    actionLabel?: string
    onAction?: () => void
    action?: ReactNode
}

export function EmptyState({
    title,
    message,
    actionLabel,
    onAction,
    action,
}: EmptyStateProps) {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{title}</Text>
            {message !== undefined ? (
                <Text style={styles.message}>{message}</Text>
            ) : null}
            {actionLabel !== undefined && onAction !== undefined ? (
                <Button
                    title={actionLabel}
                    onPress={onAction}
                    variant="secondary"
                    size="sm"
                    style={styles.action}
                />
            ) : null}
            {action}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.xxl,
        paddingHorizontal: spacing.xl,
        gap: spacing.sm,
    },
    title: {
        fontSize: fontSize.md,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
    },
    message: {
        fontSize: fontSize.sm,
        color: colors.textMuted,
        textAlign: 'center',
    },
    action: {
        marginTop: spacing.sm,
    },
})
